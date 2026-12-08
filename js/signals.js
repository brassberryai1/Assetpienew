/* Dugar MarketView 3.01 (2.19.0) - technical scans and FII / DII parsing. Pure functions, browser (window.Signals) and Node.
 *  - bars(json): Yahoo chart / spark JSON -> { SYM: { t, o, h, l, c, v, ohlc } } (daily bars)
 *  - strategies(b): one-day bullish / bearish setups (StockEdge-style Cannon / Sword / Dagger)
 *  - patterns(b): chart patterns from swing points (triangle, H&S, flag, wedge, channel, multiple top/bottom, rounding)
 *    3.01: + candlestick patterns on the latest true candle (candleTest, playbook PDF rules) and the weekly bearish screener
 *  - parseFiiDii(text): NSE /api/fiidiiTradeReact (cash market, provisional, Rs crore)
 *  - parseParticipantOI(text): NSE fao_participant_oi_DDMMYYYY.csv (F&O open interest, contracts)
 * Rule-based screens on daily closes: they describe price action, they are not advice.
 */
((root => {
  'use strict';
  function fin(x) { return typeof x === 'number' && isFinite(x); }
  function num(x) { if (fin(x)) return x; const n = parseFloat(String(x == null ? '' : x).replace(/[,\s₹]/g, '')); return isFinite(n) ? n : NaN; }

  // ---------- bars ----------
  function oneBars(c) {
    if (!c) return null;
    let ts = c.timestamp || [];
    const q = (c.indicators && c.indicators.quote && c.indicators.quote[0]) || {};
    const cl = q.close || (c.indicators && c.indicators.adjclose && c.indicators.adjclose[0] && c.indicators.adjclose[0].adjclose) || c.close || [];
    if (!ts.length && Array.isArray(c.close)) ts = c.timestamp || [];
    const out = { t: [], o: [], h: [], l: [], c: [], v: [], real: [], ohlc: !!(q.open && q.high && q.low) };
    for (let i = 0; i < cl.length; i++) {
      const C0 = cl[i];if (!fin(C0) || C0 <= 0) continue;
      const prev = out.c.length ? out.c[out.c.length - 1] : C0;
      const O = out.ohlc && fin(q.open[i]) ? q.open[i] : prev;
      const H = out.ohlc && fin(q.high[i]) ? q.high[i] : Math.max(O, C0);
      const L = out.ohlc && fin(q.low[i]) ? q.low[i] : Math.min(O, C0);
      out.t.push(ts[i] ? ts[i] * 1000 : 0);out.o.push(O);out.h.push(Math.max(H, O, C0));out.l.push(Math.min(L, O, C0));out.c.push(C0);
      out.v.push(q.volume && fin(q.volume[i]) ? q.volume[i] : NaN);
      out.real.push(out.ohlc && fin(q.open[i]) && fin(q.high[i]) && fin(q.low[i])); // true candle (open / high / low known), not close-only
    }
    // spark / chart often omit today's bar until the next day: add it from meta (regularMarketPrice / day high / low)
    const mt = c.meta || {};
    if (out.c.length && fin(mt.regularMarketPrice) && mt.regularMarketTime) {
      const lt = out.t[out.t.length - 1];
      const mtm = mt.regularMarketTime * 1000;
      if (lt && Math.floor((mtm + 19800000) / 864e5) > Math.floor((lt + 19800000) / 864e5)) {
        const pc = out.c[out.c.length - 1];
        const P = mt.regularMarketPrice;
        const MH = fin(mt.regularMarketDayHigh) ? mt.regularMarketDayHigh : Math.max(P, pc);
        const ML = fin(mt.regularMarketDayLow) ? mt.regularMarketDayLow : Math.min(P, pc);
        out.t.push(mtm);out.o.push(fin(mt.regularMarketOpen) ? mt.regularMarketOpen : pc);out.h.push(Math.max(MH, P));out.l.push(Math.min(ML, P));out.c.push(P);out.v.push(fin(mt.regularMarketVolume) ? mt.regularMarketVolume : NaN);out.real.push(fin(mt.regularMarketOpen) && fin(mt.regularMarketDayHigh) && fin(mt.regularMarketDayLow));
      }
    }
    return out.c.length ? out : null;
  }
  function bars(json) {
    const j = typeof json === 'string' ? JSON.parse(json) : json;
    const out = {};
    if (j && j.spark && j.spark.result) j.spark.result.forEach(r => { const b = oneBars(r.response && r.response[0]); if (b) out[r.symbol] = b; });
    else if (j && j.chart && j.chart.result && j.chart.result[0]) {
      const c = j.chart.result[0];
      const b = oneBars(c);
      if (b) out[(c.meta && c.meta.symbol) || '_'] = b;
    }
    else if (j && typeof j === 'object') Object.keys(j).forEach(k => { const r = j[k]; if (r && (r.close || r.timestamp)) { const b = oneBars(r); if (b) out[k] = b; } }); // v8 spark map form
    return out;
  }

  function istDay(ms) { return new Date(ms + 19800000).toISOString().slice(0, 10); }
  // 2.19.1: lay real daily candles (from exchange quotes, kept per day) over close-only bars; a newer day is appended.
  // log: { 'YYYY-MM-DD': [open, high, low, close, volume] }
  function mergeCandles(b, log) {
    if (!b || !log) return b;
    const days = Object.keys(log).sort();
    const idx = {};
    b.t.forEach((t, k) => { if (t) idx[istDay(t)] = k; });
    days.forEach(d => {
      const x = log[d]; if (!x || !(x[3] > 0)) return;
      const k = idx[d];
      if (k === undefined) {
        const lastD = b.t.length ? istDay(b.t[b.t.length - 1]) : '';
        if (d <= lastD) return;
        b.t.push(Date.parse(d + 'T10:00:00Z')); b.o.push(x[0]); b.h.push(x[1]); b.l.push(x[2]); b.c.push(x[3]); b.v.push(fin(x[4]) ? x[4] : NaN); b.real.push(fin(x[0]) && fin(x[1]) && fin(x[2]));
        idx[d] = b.t.length - 1; return;
      }
      if (fin(x[0]) && fin(x[1]) && fin(x[2])) { b.o[k] = x[0]; b.h[k] = Math.max(x[1], x[0], b.c[k]); b.l[k] = Math.min(x[2], x[0], b.c[k]); b.real[k] = true; }
      if (fin(x[4]) && !fin(b.v[k])) b.v[k] = x[4];
    });
    return b;
  }
  function lastCandle(b) { // what the newest bar is: date, open / high / low / close, true candle or close-only
    if (!b || !b.c.length) return null;
    const k = b.c.length - 1;
    return { day: b.t[k] ? istDay(b.t[k]) : '', o: b.o[k], h: b.h[k], l: b.l[k], c: b.c[k], real: !!(b.real && b.real[k]) };
  }

  // ---------- indicators ----------
  function sma(a, n, i) { if (i + 1 < n) return NaN; let s = 0; for (let k = i - n + 1; k <= i; k++) s += a[k]; return s / n; }
  function emaArr(a, n) {
    const k = 2 / (n + 1);
    const out = [];
    let e = NaN;
    for (let i = 0; i < a.length; i++) { if (i === n - 1) { let s = 0; for (let j = 0; j < n; j++) s += a[j]; e = s / n; } else if (i >= n) e = a[i] * k + e * (1 - k); out.push(i >= n - 1 ? e : NaN); }return out;
  }
  function rsiArr(c, n) {
    n = n || 14;
    const out = [];
    let ag = 0;
    let al = 0;
    for (let i = 0; i < c.length; i++) {
      if (i === 0) { out.push(NaN); continue; }
      const d = c[i] - c[i - 1];
      const g = d > 0 ? d : 0;
      const l = d < 0 ? -d : 0;
      if (i <= n) { ag += g; al += l; if (i === n) { ag /= n; al /= n; out.push(al ? 100 - 100 / (1 + ag / al) : 100); } else out.push(NaN); continue; }
      ag = (ag * (n - 1) + g) / n;al = (al * (n - 1) + l) / n;out.push(al ? 100 - 100 / (1 + ag / al) : 100);
    }
    return out;
  }
  function maxOf(a, from, to) { let m = -Infinity; for (let i = Math.max(0, from); i <= to; i++) if (a[i] > m) m = a[i]; return m; }
  function minOf(a, from, to) { let m = Infinity; for (let i = Math.max(0, from); i <= to; i++) if (a[i] < m) m = a[i]; return m; }
  function avgVol(v, from, to) {
    let s = 0;
    let n = 0;
    for (let i = Math.max(0, from); i <= to; i++) if (fin(v[i]) && v[i] > 0) { s += v[i]; n++; }return n ? s / n : NaN;
  }

  // ---------- one-day strategies ----------
  const STRATS = [
    { k: 'cannon', bias: 'bull', icon: '💥', label: 'Cannon (Momentum)', what: 'Strong momentum with up-move potential in the next session: close at a 20-day high above rising 20/50-day EMAs, RSI 60–80, a +1.5% day.' },
    { k: 'sword', bias: 'bull', icon: '🗡️', label: 'Sword (Continuation)', what: 'Uptrend resuming: price dipped to the 20-day EMA in the last few days and closed back above the previous day\'s high.' },
    { k: 'dagger', bias: 'bull', icon: '🔪', label: 'Dagger (Reversal)', what: 'Turned bullish after a fall: a bullish engulfing / hammer candle or RSI back above 40 after an oversold dip.' },
    { k: 'bcannon', bias: 'bear', icon: '🧨', label: 'Breakdown (Bearish momentum)', what: 'Strong selling: close at a 20-day low below falling 20/50-day EMAs, RSI 20–40, a −1.5% day.' },
    { k: 'bsword', bias: 'bear', icon: '⛏️', label: 'Bearish continuation', what: 'Downtrend resuming: price bounced to the 20-day EMA and closed back below the previous day\'s low.' },
    { k: 'bdagger', bias: 'bear', icon: '🪓', label: 'Bearish reversal', what: 'Turned bearish after a rise: a bearish engulfing / shooting-star candle or RSI back below 60 after an overbought run.' }
  ];
  function strategies(b) {
    const out = [];
    if (!b || b.c.length < 60) return out;
    const c = b.c;
    const o = b.o;
    const h = b.h;
    const l = b.l;
    const v = b.v;
    const i = c.length - 1;
    const e20 = emaArr(c, 20);
    const e50 = emaArr(c, 50);
    const r = rsiArr(c, 14);
    const chg = (c[i] / c[i - 1] - 1) * 100;
    const av = avgVol(v, i - 20, i - 1);
    const vr = fin(v[i]) && av > 0 ? v[i] / av : NaN;
    const volOk = !fin(vr) || vr >= 1.2; // close-only data has no volume: do not block on it
    const body = Math.abs(c[i] - o[i]);
    const rng = Math.max(h[i] - l[i], 1e-9);
    const lowWick = Math.min(o[i], c[i]) - l[i];
    const upWick = h[i] - Math.max(o[i], c[i]);
    function add(k, why) { const s = STRATS.filter(x => { return x.k === k; })[0]; out.push({ k: k, bias: s.bias, label: s.label, icon: s.icon, why: why }); }
    const vtxt = fin(vr) ? ` · volume ${vr.toFixed(1)}× avg` : '';
    // bullish
    if (c[i] > e20[i] && e20[i] > e50[i] && e20[i] > e20[i - 5] && c[i] >= maxOf(h, i - 20, i - 1) * 0.998 && r[i] >= 60 && r[i] <= 80 && chg >= 1.5 && volOk)
      add('cannon', `20-day high · RSI ${r[i].toFixed(0)} · ${(chg >= 0 ? '+' : '')}${chg.toFixed(1)}%${vtxt}`);
    let dipped = false;for (let k = i - 5; k < i; k++) if (l[k] <= e20[k] * 1.01) dipped = true;
    if (e20[i] > e50[i] && c[i] > e50[i] && e50[i] >= e50[i - 10] && dipped && c[i] > h[i - 1] && c[i] > e20[i] && r[i] >= 45 && r[i] <= 68)
      add('sword', `bounce off 20-day EMA ${e20[i].toFixed(1)} · RSI ${r[i].toFixed(0)}`);
    const fell = (maxOf(c, i - 20, i - 3) / minOf(c, i - 5, i - 1) - 1) >= 0.07 || minOf(r, i - 5, i - 1) < 35;
    const R = b.real || [];
    const real2 = !!(R[i] && R[i - 1]);
    const real1 = !!R[i];
    const engulf = real2 && c[i - 1] < o[i - 1] && c[i] > o[i] && c[i] >= o[i - 1] && o[i] <= c[i - 1];
    const hammer = real1 && lowWick >= 2 * body && upWick <= body && c[i] >= o[i] && rng > 0;
    const rsiUp = r[i] > 40 && minOf(r, i - 5, i - 1) < 32;
    if (fell && c[i] < e50[i] * 1.03 && chg > 0.5 && (engulf || hammer || rsiUp))
      add('dagger', (engulf ? 'bullish engulfing' : hammer ? 'hammer' : 'RSI back above 40') + ' after a fall · RSI ' + r[i].toFixed(0));
    // bearish
    if (c[i] < e20[i] && e20[i] < e50[i] && e20[i] < e20[i - 5] && c[i] <= minOf(l, i - 20, i - 1) * 1.002 && r[i] <= 40 && r[i] >= 20 && chg <= -1.5 && volOk)
      add('bcannon', `20-day low · RSI ${r[i].toFixed(0)} · ${chg.toFixed(1)}%${vtxt}`);
    let popped = false;for (let k2 = i - 5; k2 < i; k2++) if (h[k2] >= e20[k2] * 0.99) popped = true;
    if (e20[i] < e50[i] && c[i] < e50[i] && e50[i] <= e50[i - 10] && popped && c[i] < l[i - 1] && c[i] < e20[i] && r[i] <= 55 && r[i] >= 32)
      add('bsword', `rejected at 20-day EMA ${e20[i].toFixed(1)} · RSI ${r[i].toFixed(0)}`);
    const rose = (maxOf(c, i - 5, i - 1) / minOf(c, i - 20, i - 3) - 1) >= 0.07 || maxOf(r, i - 5, i - 1) > 65;
    const bengulf = real2 && c[i - 1] > o[i - 1] && c[i] < o[i] && c[i] <= o[i - 1] && o[i] >= c[i - 1];
    const star = real1 && upWick >= 2 * body && lowWick <= body && c[i] <= o[i] && rng > 0;
    const rsiDn = r[i] < 60 && maxOf(r, i - 5, i - 1) > 68;
    if (rose && c[i] > e50[i] * 0.97 && chg < -0.5 && (bengulf || star || rsiDn))
      add('bdagger', (bengulf ? 'bearish engulfing' : star ? 'shooting star' : 'RSI back below 60') + ' after a rise · RSI ' + r[i].toFixed(0));
    return out;
  }

  // ---------- chart patterns ----------
  const PATTERNS = [
    { k: 'triangle', icon: '🔺', label: 'Triangle Patterns', what: 'Price coils between converging trend lines; usually a continuation of the prior trend once it breaks out.' },
    { k: 'hs', icon: '👤', label: 'Head and Shoulders Patterns', what: 'Three peaks with the middle one highest (or three troughs, inverse): a trend-reversal formation.' },
    { k: 'flag', icon: '🚩', label: 'Flag Patterns', what: 'A sharp move (the pole) followed by a small, tight counter-trend consolidation: a continuation pattern.' },
    { k: 'wedge', icon: '📐', label: 'Wedge Patterns', what: 'Two converging trend lines sloping the same way; a rising wedge leans bearish, a falling wedge bullish.' },
    { k: 'channel', icon: '🛤️', label: 'Channel Patterns', what: 'Price moves between two parallel lines that act as support and resistance.' },
    { k: 'multi', icon: '⛰️', label: 'Multiple Top & Bottom Patterns', what: 'Price holds a high (double / triple top, bearish) or a low (double / triple bottom, bullish) several times.' },
    { k: 'round', icon: '🥣', label: 'Rounding Top & Bottom Patterns', what: 'A slow, curved turn in price (a saucer bottom or a dome top): a gradual reversal.' },
    { k: 'candle', icon: '🕯️', label: 'Candlestick Patterns', what: 'Reversal / continuation candles on the latest true daily candle (playbook rules). They count only at support / resistance, a moving average or VWAP.', candles: 1 },
    { k: 'rsi', icon: '📶', label: 'RSI Signals', what: 'Wilder RSI(14) on daily and weekly closes: divergences and the weekly bull (40–80) / bear (20–60) regime rules from the playbook.', rsi: 1 },
    { k: 'wkcandle', icon: '🗓️', label: 'Weekly Candlestick Patterns', what: 'The same candle rules on the weekly candle (Monday to Friday). Slower, stronger signals; a week in progress can still change.', candles: 1, wk: 1 },
    { k: 'ind', icon: '📈', label: 'Trend & Volume Signals', what: 'Golden / death cross (50 and 200 day average), MACD crossover, volume breakouts and 52-week breakouts.', ind: 1 },
    { k: 'wkbear', icon: '🗓️', label: 'Weekly Bearish Screener', what: 'Weekly close below the 50-week EMA, weekly RSI 53–62 (bear-market ceiling), weekly high touching the 20W / 50W EMA, plus a weekly bearish engulfing, shooting star or dark cloud cover.', only: 'bear' }
  ];
  function pivots(b, from, w) {
    const hi = [];
    const lo = [];
    const n = b.c.length;
    for (let i = Math.max(from, w); i < n - w; i++) {
      let isH = true;
      let isL = true;
      for (let k = i - w; k <= i + w; k++) { if (k === i) continue; if (b.h[k] > b.h[i]) isH = false; if (b.l[k] < b.l[i]) isL = false; }
      if (isH && !(hi.length && i - hi[hi.length - 1].i <= w)) hi.push({ i: i, p: b.h[i] }); // equal neighbours: keep the first
      if (isL && !(lo.length && i - lo[lo.length - 1].i <= w)) lo.push({ i: i, p: b.l[i] });
    }
    return { hi: hi, lo: lo };
  }
  function fit(pts) {
    const n = pts.length;
    let sx = 0;
    let sy = 0;
    let sxx = 0;
    let sxy = 0;
    pts.forEach(q => { sx += q.i; sy += q.p; sxx += q.i * q.i; sxy += q.i * q.p; });
    const d = n * sxx - sx * sx;if (!d) return null;
    const s = (n * sxy - sx * sy) / d;
    const a = (sy - s * sx) / n;
    const m = sy / n;
    let err = 0;pts.forEach(q => { err = Math.max(err, Math.abs(q.p - (a + s * q.i)) / m); });
    return { a: a, s: s, pct: s / m * 100, at: i => { return a + s * i; }, err: err };
  }
  function patterns(b) {
    let out = [];
    if (!b || b.c.length < 60) return out;
    const c = b.c;
    const n = c.length;
    const i = n - 1;
    const last = c[i];
    function add(k, name, bias, why, stage) { const P = PATTERNS.filter(x => { return x.k === k; })[0]; out.push({ k: k, family: P.label, icon: P.icon, name: name, bias: bias, why: why, stage: stage || 'forming' }); }
    const pv = pivots(b, Math.max(0, n - 130), 4);
    const H = pv.hi;
    const L = pv.lo;
    // multiple tops / bottoms: last 2-3 swing highs within 3%, a real dip between, price still near
    function multi(arr, top) {
      if (arr.length < 2) return;
      const lastP = arr.slice(-3);
      const group = [lastP[lastP.length - 1]];
      for (let k = lastP.length - 2; k >= 0; k--) { if (Math.abs(lastP[k].p / group[0].p - 1) <= 0.03 && group[group.length - 1].i - lastP[k].i >= 8) group.push(lastP[k]); else break; }
      if (group.length < 2) return;
      const a = group[group.length - 1].i;
      const z = group[0].i;
      const lvl = group.reduce((s, q) => { return s + q.p; }, 0) / group.length;
      const mid = top ? minOf(b.l, a, z) : maxOf(b.h, a, z);
      const depth = top ? 1 - mid / lvl : mid / lvl - 1;
      if (depth < 0.05 || i - z > 25) return;
      const nm = (group.length >= 3 ? 'Triple ' : 'Double ') + (top ? 'top' : 'bottom');
      const broke = top ? last < mid : last > mid;
      add('multi', nm, top ? 'bear' : 'bull', (top ? 'peaks' : 'lows') + ' near ' + lvl.toFixed(1) + ' · neckline ' + mid.toFixed(1), broke ? 'breakout' : 'forming');
    }
    multi(H, true);multi(L, false);
    // head and shoulders (and inverse)
    function hs(arr, top) {
      if (arr.length < 3) return;
      const s1 = arr[arr.length - 3];
      const hd = arr[arr.length - 2];
      const s2 = arr[arr.length - 1];
      if (i - s2.i > 20 || s2.i - s1.i < 15) return;
      const big = top ? hd.p > Math.max(s1.p, s2.p) * 1.03 : hd.p < Math.min(s1.p, s2.p) * 0.97;
      const even = Math.abs(s1.p / s2.p - 1) <= 0.05;
      if (!big || !even) return;
      const neck = top ? Math.min(minOf(b.l, s1.i, hd.i), minOf(b.l, hd.i, s2.i)) : Math.max(maxOf(b.h, s1.i, hd.i), maxOf(b.h, hd.i, s2.i));
      add('hs', top ? 'Head and shoulders' : 'Inverse head and shoulders', top ? 'bear' : 'bull', `head ${hd.p.toFixed(1)} · neckline ${neck.toFixed(1)}`, (top ? last < neck : last > neck) ? 'breakout' : 'forming');
    }
    hs(H, true);hs(L, false);
    const H2 = H.filter(q => { return q.i >= n - 70; });
    const L2 = L.filter(q => { return q.i >= n - 70; });
    if (H2.length >= 2 && L2.length >= 2 && H2.length + L2.length >= 5) {
      const fh = fit(H2);
      const fl = fit(L2);
      if (fh && fl && fh.err < 0.04 && fl.err < 0.04) {
        const w0 = fh.at(Math.min(H2[0].i, L2[0].i)) - fl.at(Math.min(H2[0].i, L2[0].i));
        const w1 = fh.at(i) - fl.at(i);
        const flatT = 0.04;
        const sH = fh.pct;
        const sL = fl.pct;
        const conv = w1 > 0 && w1 < w0 * 0.75;
        const inside = last <= fh.at(i) * 1.02 && last >= fl.at(i) * 0.98;
        const stage = last > fh.at(i) * 1.005 ? 'breakout' : (last < fl.at(i) * 0.995 ? 'breakdown' : 'forming');
        const lv = ` · resistance ${fh.at(i).toFixed(1)} · support ${fl.at(i).toFixed(1)}`;
        if (conv && (inside || stage !== 'forming')) {
          if (sH < -flatT && sL > flatT) add('triangle', 'Symmetrical triangle', stage === 'breakdown' ? 'bear' : (stage === 'breakout' ? 'bull' : 'neutral'), `lower highs, higher lows${lv}`, stage);
          else if (Math.abs(sH) <= flatT && sL > flatT) add('triangle', 'Ascending triangle', 'bull', `flat top, rising lows${lv}`, stage);
          else if (sH < -flatT && Math.abs(sL) <= flatT) add('triangle', 'Descending triangle', 'bear', `falling highs, flat bottom${lv}`, stage);
          else if (sH > flatT && sL > flatT && sL > sH) add('wedge', 'Rising wedge', 'bear', `both lines rising, converging${lv}`, stage);
          else if (sH < -flatT && sL < -flatT && sH < sL) add('wedge', 'Falling wedge', 'bull', `both lines falling, converging${lv}`, stage);
        } else if (w1 > 0 && Math.abs(w1 / w0 - 1) <= 0.3 && (sH * sL > 0 || (Math.abs(sH) <= flatT && Math.abs(sL) <= flatT)) && inside) {
          const dir = Math.abs(sH + sL) / 2 <= flatT ? 'Horizontal' : (sH > 0 ? 'Ascending' : 'Descending');
          add('channel', dir + ' channel', dir === 'Ascending' ? 'bull' : (dir === 'Descending' ? 'bear' : 'neutral'), `parallel lines${lv}`, stage);
        }
      }
    }
    // flag: pole of >=10% in <=12 bars ending 4-15 bars ago, then a tight drift against it
    for (let end = i - 4; end >= i - 15 && end > 15; end--) {
      const st = end - 10;
      const cons = { hi: maxOf(b.h, end + 1, i), lo: minOf(b.l, end + 1, i) };
      const pmin = minOf(c, st, end);
      const pmax = maxOf(c, st, end);
      const up = c[end] / pmin - 1;
      const dn = 1 - c[end] / pmax;
      const cdrift = (c[i] / c[end + 1] - 1);
      if (up >= 0.12 && c[end] >= pmax && c[end] >= maxOf(c, end - 25, end) && cons.hi <= c[end] * 1.02 && (cons.hi / cons.lo - 1) <= up * 0.4 && cdrift <= 0.01 && last >= c[end] * (1 - up * 0.5)) {
        add('flag', 'Bull flag', 'bull', 'pole +' + (up * 100).toFixed(0) + '% · consolidating ' + (i - end) + ' days', last > maxOf(b.h, end + 1, i - 1) * 0.995 ? 'breakout' : 'forming'); break; }
      if (dn >= 0.12 && c[end] <= pmin && c[end] <= minOf(c, end - 25, end) && cons.lo >= c[end] * 0.98 && (cons.hi / cons.lo - 1) <= dn * 0.4 && cdrift >= -0.01 && last <= c[end] * (1 + dn * 0.5)) {
        add('flag', 'Bear flag', 'bear', 'pole −' + (dn * 100).toFixed(0) + '% · consolidating ' + (i - end) + ' days', last < minOf(b.l, end + 1, i - 1) * 1.005 ? 'breakdown' : 'forming'); break; }
    }
    const N = Math.min(80, n);
    const xs = [];
    const ys = [];
    for (let q = n - N; q < n; q++) { xs.push((q - (n - N)) / N); ys.push(c[q]); }
    const qf = quad(xs, ys);
    if (qf && qf.r2 > 0.85) {
      const vx = -qf.b / (2 * qf.a);
      if (vx > 0.3 && vx < 0.75) {
        const rim = qf.a > 0 ? Math.max(ys[0], maxOf(ys, 0, 10)) : Math.min(ys[0], minOf(ys, 0, 10));
        const amp = Math.abs(qf.a) * 0.25 / (ys.reduce((s, y) => { return s + y; }, 0) / ys.length);
        const vy = qf.a * vx * vx + qf.b * vx + qf.c;
        const edges = qf.a > 0 ? Math.min(ys[0], ys[ys.length - 1]) / vy - 1 : 1 - Math.max(ys[0], ys[ys.length - 1]) / vy;
        if (amp >= 0.05 && edges >= 0.06) add('round', qf.a > 0 ? 'Rounding bottom' : 'Rounding top', qf.a > 0 ? 'bull' : 'bear', `curved ${(qf.a > 0 ? 'base' : 'dome')} over ${N} days · rim ${rim.toFixed(1)}`, (qf.a > 0 ? last > rim : last < rim) ? 'breakout' : 'forming');
      }
    }
    // 3.01: candlestick patterns on the latest true candle + the weekly bearish screener
    out = out.concat(candlePatterns(b, emaArr(c, 20), emaArr(c, 50), rsiArr(c, 14)));
    out = out.concat(weeklyCandles(b));
    out = out.concat(indSignals(b));
    const wb = weeklyBear(b);if (wb) out.push(wb);
    out = out.concat(rsiSignals(b));
    return out;
  }
  function quad(x, y) {
    const n = x.length;
    const S = [0, 0, 0, 0, 0];
    const T = [0, 0, 0];
    for (let i = 0; i < n; i++) { let p = 1; for (let k = 0; k < 5; k++) { S[k] += p; if (k < 3) T[k] += p * y[i]; p *= x[i]; } }
    const M = [[S[4], S[3], S[2], T[2]], [S[3], S[2], S[1], T[1]], [S[2], S[1], S[0], T[0]]];
    for (let col = 0; col < 3; col++) { const piv = M[col][col]; if (!piv) return null; for (let r = 0; r < 3; r++) if (r !== col) { const f = M[r][col] / piv; for (let cc = col; cc < 4; cc++) M[r][cc] -= f * M[col][cc]; } }
    const a = M[0][3] / M[0][0];
    const b = M[1][3] / M[1][1];
    const c0 = M[2][3] / M[2][2];
    const my = T[0] / n;
    let ssT = 0;
    let ssE = 0;
    for (let j = 0; j < n; j++) { const fy = a * x[j] * x[j] + b * x[j] + c0; ssT += (y[j] - my) * (y[j] - my); ssE += (y[j] - fy) * (y[j] - fy); }
    return { a: a, b: b, c: c0, r2: ssT ? 1 - ssE / ssT : 0 };
  }

  // ---------- 3.01: candlestick patterns (rules from the "Candlestick, RSI & VWAP Trading Playbook" PDF) ----------
  // Body = |C - O| · Upper wick = H - max(O, C) · Lower wick = min(O, C) - L. Candle 1 is the oldest, the last one is the latest.
  // Only true candles (open / high / low known) are tested: close-only bars have no real wicks.
  const CANDLES = [
    { k: 'hammer', bias: 'bull', n: 1, name: 'Hammer', what: 'Small real body near the top of the range with a long lower shadow showing sharp rejection of lower prices.', rule: 'Lower wick ≥ 2 × body; upper wick ≤ 0.3 × body' },
    { k: 'dragonfly', bias: 'bull', n: 1, name: 'Dragonfly doji', what: 'Open and close virtually at the session high with a long lower shadow at a key demand level.', rule: 'Body ≤ 0.1 × (High − Low); lower wick ≥ 2 × upper wick' },
    { k: 'bullengulf', bias: 'bull', n: 2, name: 'Bullish engulfing', what: 'A small red candle is completely swallowed by a large green candle on the next day, shifting control to buyers.', rule: 'C1 < O1 and C2 > O2; O2 ≤ C1 and C2 ≥ O1' },
    { k: 'piercing', bias: 'bull', n: 2, name: 'Piercing line', what: 'A green candle opens below the prior low and closes past the 50% midpoint of the previous red body.', rule: 'C1 < O1; O2 < L1; C2 > (O1 + C1) ÷ 2 and C2 < O1' },
    { k: 'morningstar', bias: 'bull', n: 3, name: 'Morning star', what: 'Large red candle, a small indecision candle at the low, then a strong green candle closing deep into candle 1.', rule: 'C1 < O1; |C2 − O2| < 0.3 × |C1 − O1|; C3 > (O1 + C1) ÷ 2 (candle 3 green)' },
    { k: 'soldiers', bias: 'bull', n: 3, name: 'Three white soldiers', what: 'Three green candles in a row, each opening inside the prior body and closing near its high.', rule: 'C1 > O1, C2 > O2, C3 > O3; C3 > C2 > C1; O2 > O1; O3 > O2 (opens inside prior body, close in top 25% of range)' },
    { k: 'shootingstar', bias: 'bear', n: 1, name: 'Shooting star', what: 'Small real body near the bottom with a long upper shadow after buyers fail to hold a rally.', rule: 'Upper wick ≥ 2 × body; lower wick ≤ 0.3 × body' },
    { k: 'gravestone', bias: 'bear', n: 1, name: 'Gravestone doji', what: 'Open and close sit right at the day\'s low with a tall upper wick rejecting overhead supply.', rule: 'Body ≤ 0.1 × (High − Low); upper wick ≥ 2 × lower wick' },
    { k: 'bearengulf', bias: 'bear', n: 2, name: 'Bearish engulfing', what: 'A small green candle is completely engulfed by a large red candle, showing sellers in control.', rule: 'C1 > O1 and C2 < O2; O2 ≥ C1 and C2 ≤ O1' },
    { k: 'darkcloud', bias: 'bear', n: 2, name: 'Dark cloud cover', what: 'A red candle opens above the prior high and closes below the 50% midpoint of the previous green body.', rule: 'C1 > O1; O2 > H1; C2 < (O1 + C1) ÷ 2 and C2 > O1' },
    { k: 'eveningstar', bias: 'bear', n: 3, name: 'Evening star', what: 'Strong green candle, a small indecision candle at the peak, then a large red candle closing deep into candle 1.', rule: 'C1 > O1; |C2 − O2| < 0.3 × |C1 − O1|; C3 < (O1 + C1) ÷ 2 (candle 3 red)' },
    { k: 'crows', bias: 'bear', n: 3, name: 'Three black crows', what: 'Three red candles in a row, each opening inside the prior body and closing near its low.', rule: 'C1 < O1, C2 < O2, C3 < O3; C3 < C2 < C1; O2 < O1; O3 < O2 (opens inside prior body, close in bottom 25% of range)' }
    ,
    { k: 'bullharami', bias: 'bull', n: 2, name: 'Bullish harami', what: 'A big red candle followed by a small green candle held inside its body: selling is running out of steam.', rule: 'C1 < O1 with body ≥ 50% of its range; C2 > O2; O2 > C1 and C2 < O1; body 2 ≤ 0.6 × body 1' },
    { k: 'tweezerbottom', bias: 'bull', n: 2, name: 'Tweezer bottom', what: 'Two candles with the same low after a fall, red then green: the low was defended twice.', rule: 'C1 < O1, C2 > O2; lows within 0.15%; price lower than 5 sessions earlier' },
    { k: 'invhammer', bias: 'bull', n: 1, name: 'Inverted hammer', what: 'Small body at the bottom with a long upper shadow after a fall: buyers tried a rally, needs a green candle next to confirm.', rule: 'Upper wick ≥ 2 × body; lower wick ≤ 0.3 × body; close lower than 5 sessions earlier by 3%+' },
    { k: 'bullmarubozu', bias: 'bull', n: 1, name: 'Bullish marubozu', what: 'A big green candle with almost no wicks: buyers controlled the whole day.', rule: 'Body ≥ 90% of range; range ≥ 1.2% of open; C > O' },
    { k: 'insideup', bias: 'bull', n: 3, name: 'Three inside up', what: 'Bullish harami followed by a green candle closing above candle 1\'s open: the turn is confirmed.', rule: 'Candle 1 red, candle 2 green inside its body, C3 > O3 and C3 > O1' },
    { k: 'bearharami', bias: 'bear', n: 2, name: 'Bearish harami', what: 'A big green candle followed by a small red candle held inside its body: buying is losing steam.', rule: 'C1 > O1 with body ≥ 50% of its range; C2 < O2; O2 < C1 and C2 > O1; body 2 ≤ 0.6 × body 1' },
    { k: 'tweezertop', bias: 'bear', n: 2, name: 'Tweezer top', what: 'Two candles with the same high after a rise, green then red: the high was rejected twice.', rule: 'C1 > O1, C2 < O2; highs within 0.15%; price higher than 5 sessions earlier' },
    { k: 'hangingman', bias: 'bear', n: 1, name: 'Hanging man', what: 'Hammer-shaped candle after a rise: sellers showed up, a red candle next confirms.', rule: 'Lower wick ≥ 2 × body; upper wick ≤ 0.3 × body; close higher than 5 sessions earlier by 3%+' },
    { k: 'bearmarubozu', bias: 'bear', n: 1, name: 'Bearish marubozu', what: 'A big red candle with almost no wicks: sellers controlled the whole day.', rule: 'Body ≥ 90% of range; range ≥ 1.2% of open; C < O' },
    { k: 'insidedown', bias: 'bear', n: 3, name: 'Three inside down', what: 'Bearish harami followed by a red candle closing below candle 1\'s open: the turn is confirmed.', rule: 'Candle 1 green, candle 2 red inside its body, C3 < O3 and C3 < O1' },
    { k: 'doji', bias: 'neutral', n: 1, name: 'Doji', what: 'Open and close almost equal with wicks on both sides: buyers and sellers are balanced. Look at the next candle.', rule: 'Body ≤ 0.1 × range; neither wick twice the other' },
    { k: 'spinning', bias: 'neutral', n: 1, name: 'Spinning top', what: 'Small body with wicks on both sides: indecision after a move.', rule: 'Body between 10% and 30% of range; both wicks ≥ body' }
  ];
  // which candle patterns end at bar i (pure geometry, no context). b: { o, h, l, c }
  function candleTest(b, i) {
    const o = b.o;
    const h = b.h;
    const l = b.l;
    const c = b.c;
    const hit = {};
    function body(k) { return Math.abs(c[k] - o[k]); }
    function up(k) { return h[k] - Math.max(o[k], c[k]); }
    function lw(k) { return Math.min(o[k], c[k]) - l[k]; }
    function rng(k) { return h[k] - l[k]; }
    if (i < 0 || !fin(c[i])) return [];
    const B = body(i);
    const R = rng(i);
    const U = up(i);
    const W = lw(i);
    if (R > 0) {
      const doji = B <= 0.1 * R;
      if (doji && W >= 2 * U && W > 0) hit.dragonfly = 1;
      if (doji && U >= 2 * W && U > 0) hit.gravestone = 1;
      if (B > 0 && W >= 2 * B && U <= 0.3 * B) hit.hammer = 1;
      if (B > 0 && U >= 2 * B && W <= 0.3 * B) hit.shootingstar = 1;
    }
    if (i >= 1) {
      const p = i - 1;
      if (c[p] < o[p] && c[i] > o[i] && o[i] <= c[p] && c[i] >= o[p]) hit.bullengulf = 1;
      if (c[p] > o[p] && c[i] < o[i] && o[i] >= c[p] && c[i] <= o[p]) hit.bearengulf = 1;
      const mid = (o[p] + c[p]) / 2;
      if (c[p] < o[p] && o[i] < l[p] && c[i] > mid && c[i] < o[p]) hit.piercing = 1;
      if (c[p] > o[p] && o[i] > h[p] && c[i] < mid && c[i] > o[p]) hit.darkcloud = 1;
    }
    if (i >= 2) {
      const a = i - 2;
      const m = i - 1;
      const mid1 = (o[a] + c[a]) / 2;
      const small = body(m) < 0.3 * body(a);
      if (c[a] < o[a] && small && c[i] > mid1 && c[i] > o[i]) hit.morningstar = 1;
      if (c[a] > o[a] && small && c[i] < mid1 && c[i] < o[i]) hit.eveningstar = 1;
      const g = [a, m, i].every(k => { return c[k] > o[k] && rng(k) > 0 && (h[k] - c[k]) <= 0.25 * rng(k); });
      if (g && c[i] > c[m] && c[m] > c[a] && o[m] > o[a] && o[i] > o[m] && o[m] <= c[a] && o[i] <= c[m]) hit.soldiers = 1;
      const r = [a, m, i].every(k => { return c[k] < o[k] && rng(k) > 0 && (c[k] - l[k]) <= 0.25 * rng(k); });
      if (r && c[i] < c[m] && c[m] < c[a] && o[m] < o[a] && o[i] < o[m] && o[m] >= c[a] && o[i] >= c[m]) hit.crows = 1;
    }
    // 4.25: more candles
    if (R > 0) {
      if (B <= 0.1 * R && !hit.dragonfly && !hit.gravestone && U < 2 * W + 1e-12 && W < 2 * U + 1e-12) hit.doji = 1;
      if (B > 0.1 * R && B <= 0.3 * R && U >= B && W >= B) hit.spinning = 1;
      if (B >= 0.9 * R && R >= 0.012 * o[i]) { if (c[i] > o[i]) hit.bullmarubozu = 1; else if (c[i] < o[i]) hit.bearmarubozu = 1; }
      if (i >= 6) {
        const dn = c[i - 1] < c[i - 6] * 0.97;
        const upT = c[i - 1] > c[i - 6] * 1.03;
        if (hit.shootingstar && dn) { hit.invhammer = 1; delete hit.shootingstar; }
        if (hit.hammer && upT) { hit.hangingman = 1; delete hit.hammer; }
      }
    }
    if (i >= 1) {
      const p = i - 1;
      const bp = body(p);
      const rp = rng(p);
      if (rp > 0 && bp >= 0.5 * rp && B > 0 && B <= 0.6 * bp) {
        if (c[p] < o[p] && c[i] > o[i] && o[i] > c[p] && c[i] < o[p]) hit.bullharami = 1;
        if (c[p] > o[p] && c[i] < o[i] && o[i] < c[p] && c[i] > o[p]) hit.bearharami = 1;
      }
      if (i >= 5) {
        const tol = 0.0015;
        if (c[p] < o[p] && c[i] > o[i] && Math.abs(l[i] - l[p]) <= tol * l[p] && c[p] < c[i - 5]) hit.tweezerbottom = 1;
        if (c[p] > o[p] && c[i] < o[i] && Math.abs(h[i] - h[p]) <= tol * h[p] && c[p] > c[i - 5]) hit.tweezertop = 1;
      }
    }
    if (i >= 2) {
      const a = i - 2;
      const m = i - 1;
      const ba = body(a);
      const ra = rng(a);
      if (ra > 0 && ba >= 0.5 * ra && body(m) <= 0.6 * ba) {
        if (c[a] < o[a] && c[m] > o[m] && o[m] > c[a] && c[m] < o[a] && c[i] > o[i] && c[i] > o[a]) hit.insideup = 1;
        if (c[a] > o[a] && c[m] < o[m] && o[m] < c[a] && c[m] > o[a] && c[i] < o[i] && c[i] < o[a]) hit.insidedown = 1;
      }
    }
    // a doji-shaped candle is reported as the doji, not also as a hammer / shooting star
    if (hit.dragonfly) delete hit.hammer;
    if (hit.gravestone) delete hit.shootingstar;
    return CANDLES.filter(x => { return hit[x.k]; });
  }
  // weekly candles from daily bars (IST weeks, Monday start); real only when every day in the week is a true candle
  function weekly(b) {
    const out = { t: [], o: [], h: [], l: [], c: [], v: [], real: [], days: [] };
    let key = null;
    for (let k = 0; k < b.c.length; k++) {
      const d = new Date((b.t[k] || 0) + 19800000);
      const dow = (d.getUTCDay() + 6) % 7;
      const wk = Math.floor(((b.t[k] || 0) + 19800000) / 864e5) - dow;
      if (wk !== key) { key = wk; out.t.push(b.t[k]); out.o.push(b.o[k]); out.h.push(b.h[k]); out.l.push(b.l[k]); out.c.push(b.c[k]); out.v.push(fin(b.v[k]) ? b.v[k] : 0); out.real.push(!!(b.real && b.real[k])); out.days.push(dow); continue; }
      const j = out.c.length - 1;
      out.h[j] = Math.max(out.h[j], b.h[k]);out.l[j] = Math.min(out.l[j], b.l[k]);out.c[j] = b.c[k];out.v[j] += fin(b.v[k]) ? b.v[k] : 0;
      out.real[j] = out.real[j] && !!(b.real && b.real[k]);out.days[j] = dow;
    }
    return out;
  }
  // anchored VWAP from bar `from` (typical price × volume); NaN without volume
  function avwap(b, from, to) {
    let pv = 0;
    let vv = 0;
    for (let k = Math.max(0, from); k <= to; k++) if (fin(b.v[k]) && b.v[k] > 0) { pv += (b.h[k] + b.l[k] + b.c[k]) / 3 * b.v[k]; vv += b.v[k]; }
    return vv > 0 ? pv / vv : NaN;
  }
  function rsiZone(x, wk) {
    if (!fin(x)) return '';
    if (wk) return x >= 75 ? 'super-trend (75+)' : x >= 62 ? 'strong (62–75)' : x >= 53 ? (x <= 62 ? '53–62: bull continuation / bear ceiling' : '') : x >= 40 ? '40–53: bull support floor zone' : x >= 35 ? '35–40: bull regime at risk' : 'below 35: bear / oversold';
    return x >= 70 ? 'overbought (70+)' : x <= 30 ? 'oversold (30−)' : x >= 60 ? 'strong (60–70)' : x <= 40 ? 'weak (30–40)' : 'neutral (40–60)';
  }
  // context for a candle at the latest bar: near 20 / 50 EMA, RSI zone + divergence, VWAP side, weekly RSI regime
  function candleContext(b, bias, e20, e50, r, wr) {
    const i = b.c.length - 1;
    const tags = [];
    const lvl = [];
    const near = 0.015;
    const lo = Math.min(b.l[i], b.l[i - 1] || b.l[i]);
    const hi = Math.max(b.h[i], b.h[i - 1] || b.h[i]);
    function touch(x) { return fin(x) && (bias === 'bull' ? (lo <= x * (1 + near) && b.c[i] >= x * (1 - near)) : (hi >= x * (1 - near) && b.c[i] <= x * (1 + near))); }
    if (touch(e20[i])) lvl.push('20 EMA');if (touch(e50[i])) lvl.push('50 EMA');
    const n52 = Math.min(250, b.c.length);
    const from = i - n52 + 1;
    let ext = from;
    var k;
    for (k = from; k <= i; k++) if (bias === 'bull' ? b.l[k] < b.l[ext] : b.h[k] > b.h[ext]) ext = k;
    const av = ext < i ? avwap(b, ext, i) : NaN;
    if (touch(av)) lvl.push('AVWAP');
    const sr = bias === 'bull' ? minOf(b.l, i - 20, i - 2) : maxOf(b.h, i - 20, i - 2);
    if (fin(sr) && (bias === 'bull' ? lo <= sr * (1 + near) : hi >= sr * (1 - near))) lvl.push(bias === 'bull' ? '20-day support' : '20-day resistance');
    tags.push(lvl.length ? `📍 at ${lvl.join(' / ')}` : 'not at a key level');
    if (fin(r[i])) tags.push(`RSI ${r[i].toFixed(0)} ${rsiZone(r[i])}`);
    if (fin(av)) tags.push((b.c[i] >= av ? 'above' : 'below') + ' AVWAP from 52-wk ' + (bias === 'bull' ? 'low' : 'high') + ' ' + av.toFixed(1));
    let div = false;
    let j = -1;
    for (k = Math.max(15, i - 30); k <= i - 5; k++) if (j < 0 || (bias === 'bull' ? b.l[k] < b.l[j] : b.h[k] > b.h[j])) j = k;
    if (j >= 0 && fin(r[j]) && fin(r[i])) div = bias === 'bull' ? (lo < b.l[j] && r[i] > r[j]) : (hi > b.h[j] && r[i] < r[j]);
    if (div) tags.push(bias === 'bull' ? 'bullish RSI divergence' : 'bearish RSI divergence');
    if (fin(wr)) tags.push(`weekly RSI ${wr.toFixed(0)} (${rsiZone(wr, true)})`);
    const vwapOk = fin(av) && (bias === 'bull' ? b.c[i] > av : b.c[i] < av);
    const conf = lvl.length > 0 && div && vwapOk;
    return { tags: tags, at: lvl.length > 0, div: div, conf: conf };
  }
  // candle hits at the latest bar, as pattern rows (k 'candle', bias bull / bear only)
  function candlePatterns(b, e20, e50, r) {
    const out = [];
    const i = b.c.length - 1;
    const R = b.real || [];
    if (!R[i]) return out;
    const wk = weekly(b);
    const wr = rsiArr(wk.c, 14);
    const wri = wr[wr.length - 1];
    candleTest(b, i).forEach(P => {
      for (var k = i - P.n + 1; k <= i; k++) if (!R[k]) return; // every candle in the pattern must be a true candle
      if (P.bias === 'neutral') { out.push({ k: 'candle', ck: P.k, family: 'Candlestick Patterns', icon: '🕯️', name: P.name, bias: 'neutral', why: P.rule, stage: 'indecision', soft: 1 }); return; }
      const cx = candleContext(b, P.bias, e20, e50, r, wri);
      out.push({ k: 'candle', ck: P.k, family: 'Candlestick Patterns', icon: '🕯️', name: P.name, bias: P.bias, why: P.rule + ' · ' + cx.tags.join(' · '), stage: cx.conf ? 'confluence' : (cx.at ? 'atlevel' : 'nolevel'), soft: 1 });
    });
    return out;
  }
  // 4.25: candle patterns on the latest weekly candle
  function weeklyCandles(b) {
    const wk = weekly(b);
    const i = wk.c.length - 1;
    const out = [];
    if (i < 6 || !wk.real[i]) return out;
    const closed = wk.days[i] >= 4;
    candleTest(wk, i).forEach(P => {
      for (let k = i - P.n + 1; k <= i; k++) if (!wk.real[k]) return;
      out.push({ k: 'wkcandle', ck: P.k, family: 'Weekly Candlestick Patterns', icon: '🗓️', name: 'Weekly ' + P.name, bias: P.bias, why: P.rule + ` · weekly candle O ${wk.o[i].toFixed(1)} H ${wk.h[i].toFixed(1)} L ${wk.l[i].toFixed(1)} C ${wk.c[i].toFixed(1)}`, stage: P.bias === 'neutral' ? 'indecision' : (closed ? 'weekclosed' : 'weekopen'), soft: 1 });
    });
    return out;
  }
  // 4.25: trend and volume signals
  const INDS = [
    { k: 'golden', bias: 'bull', name: 'Golden cross', rule: '50-day average crosses above the 200-day average in the last 5 sessions' },
    { k: 'macdbull', bias: 'bull', name: 'MACD bullish crossover', rule: 'MACD line (12, 26) crosses above its 9-day signal line in the last 3 sessions' },
    { k: 'volbreak', bias: 'bull', name: 'Volume breakout', rule: 'Close above the highest close of the previous 20 sessions with volume at least 1.5 × its 20-day average' },
    { k: 'hi52', bias: 'bull', name: '52-week high breakout', rule: 'Close above the highest close of the previous year (at least 6 months of data)' },
    { k: 'death', bias: 'bear', name: 'Death cross', rule: '50-day average crosses below the 200-day average in the last 5 sessions' },
    { k: 'macdbear', bias: 'bear', name: 'MACD bearish crossover', rule: 'MACD line (12, 26) crosses below its 9-day signal line in the last 3 sessions' },
    { k: 'volbreakdn', bias: 'bear', name: 'Volume breakdown', rule: 'Close below the lowest close of the previous 20 sessions with volume at least 1.5 × its 20-day average' },
    { k: 'lo52', bias: 'bear', name: '52-week low breakdown', rule: 'Close below the lowest close of the previous year (at least 6 months of data)' }
  ];
  function macdArr(c) {
    const e12 = emaArr(c, 12);
    const e26 = emaArr(c, 26);
    const m = c.map((x, i) => { return fin(e12[i]) && fin(e26[i]) ? e12[i] - e26[i] : NaN; });
    const s = m.map(() => NaN);
    const first = m.findIndex(x => { return fin(x); });
    if (first >= 0 && m.length - first >= 9) {
      let e = 0;
      for (let j = first; j < first + 9; j++) e += m[j];
      e /= 9;
      s[first + 8] = e;
      const k = 2 / 10;
      for (let j = first + 9; j < m.length; j++) { e = m[j] * k + e * (1 - k); s[j] = e; }
    }
    return { m: m, s: s };
  }
  function indSignals(b) {
    const out = [];
    const c = b.c;
    const n = c.length;
    const i = n - 1;
    if (n < 40) return out;
    function add(key, why, fresh) { const R = INDS.filter(x => { return x.k === key; })[0]; out.push({ k: 'ind', ik: key, family: 'Trend & Volume Signals', icon: '📈', name: R.name, bias: R.bias, why: why + ' · ' + R.rule, stage: 'fresh', soft: 1 }); }
    function ago(d) { return d === 0 ? 'today' : d + ' session' + (d === 1 ? '' : 's') + ' ago'; }
    // golden / death cross
    if (n >= 205) {
      for (let j = i; j >= i - 4; j--) {
        const a0 = sma(c, 50, j - 1), b0 = sma(c, 200, j - 1), a1 = sma(c, 50, j), b1 = sma(c, 200, j);
        if (!(fin(a0) && fin(b0) && fin(a1) && fin(b1))) continue;
        if (a0 <= b0 && a1 > b1) { add('golden', `50-day ${a1.toFixed(1)} over 200-day ${b1.toFixed(1)}, ${ago(i - j)}`); break; }
        if (a0 >= b0 && a1 < b1) { add('death', `50-day ${a1.toFixed(1)} under 200-day ${b1.toFixed(1)}, ${ago(i - j)}`); break; }
      }
    }
    // MACD
    const mc = macdArr(c);
    for (let j = i; j >= i - 2; j--) {
      if (!(fin(mc.m[j]) && fin(mc.s[j]) && fin(mc.m[j - 1]) && fin(mc.s[j - 1]))) continue;
      if (mc.m[j - 1] <= mc.s[j - 1] && mc.m[j] > mc.s[j]) { add('macdbull', `MACD ${mc.m[j].toFixed(2)} over signal ${mc.s[j].toFixed(2)}, ${ago(i - j)}`); break; }
      if (mc.m[j - 1] >= mc.s[j - 1] && mc.m[j] < mc.s[j]) { add('macdbear', `MACD ${mc.m[j].toFixed(2)} under signal ${mc.s[j].toFixed(2)}, ${ago(i - j)}`); break; }
    }
    // volume breakout / breakdown
    if (n >= 22) {
      const av = avgVol(b.v, i - 20, i - 1);
      const vr = fin(b.v[i]) && fin(av) && av > 0 ? b.v[i] / av : NaN;
      const hi20 = maxOf(c, i - 20, i - 1);
      const lo20 = minOf(c, i - 20, i - 1);
      if (fin(vr) && vr >= 1.5) {
        if (c[i] > hi20) add('volbreak', `close ${c[i].toFixed(1)} over 20-day high ${hi20.toFixed(1)} on ${vr.toFixed(1)}× volume`);
        else if (c[i] < lo20) add('volbreakdn', `close ${c[i].toFixed(1)} under 20-day low ${lo20.toFixed(1)} on ${vr.toFixed(1)}× volume`);
      }
    }
    // 52-week breakout / breakdown
    if (n >= 126) {
      const from = Math.max(0, i - 250);
      const hi = maxOf(c, from, i - 1);
      const lo = minOf(c, from, i - 1);
      if (c[i] > hi) add('hi52', `close ${c[i].toFixed(1)} over the previous high ${hi.toFixed(1)}`);
      else if (c[i] < lo) add('lo52', `close ${c[i].toFixed(1)} under the previous low ${lo.toFixed(1)}`);
    }
    return out;
  }
  // 4.25: how did each candle pattern do on this stock's past bars? fwd = change after `H` sessions
  function candleHistory(b, H, from) {
    H = H || 5;
    const out = [];
    const n = b.c.length;
    const R = b.real || [];
    for (let i = Math.max(10, from || 10); i < n; i++) {
      if (!R[i]) continue;
      candleTest(b, i).forEach(P => {
        for (let k = i - P.n + 1; k <= i; k++) if (!R[k]) return;
        out.push({ i: i, k: P.k, bias: P.bias, n: P.n, fwd: i + H < n ? b.c[i + H] / b.c[i] - 1 : null });
      });
    }
    return out;
  }
  // add one stock's history to a { k: { n, done, win, sum } } tally
  function tallyHistory(tally, hist) {
    hist.forEach(x => {
      const t = tally[x.k] || (tally[x.k] = { n: 0, done: 0, win: 0, sum: 0 });
      t.n++;
      if (x.fwd === null || x.bias === 'neutral') return;
      t.done++; t.sum += x.fwd;
      if (x.bias === 'bull' ? x.fwd > 0 : x.fwd < 0) t.win++;
    });
    return tally;
  }
  // PDF section 5: weekly bearish screener (Close < EMA50w; RSI14w 53–62; High ≥ 0.99 × EMA20w or EMA50w; bearish candle)
  function weeklyBear(b) {
    const wk = weekly(b);
    const n = wk.c.length;
    const i = n - 1;
    if (n < 52) return null;
    const e20 = emaArr(wk.c, 20);
    const e50 = emaArr(wk.c, 50);
    const r = rsiArr(wk.c, 14);
    if (!(fin(e50[i]) && fin(r[i]))) return null;
    if (!(wk.c[i] < e50[i])) return null;
    if (!(r[i] >= 53 && r[i] <= 62)) return null;
    if (!(wk.h[i] >= e20[i] * 0.99 || wk.h[i] >= e50[i] * 0.99)) return null;
    if (!wk.real[i]) return null;
    const names = candleTest(wk, i).filter(P => { return (P.k === 'bearengulf' || P.k === 'darkcloud') ? wk.real[i - 1] : P.k === 'shootingstar'; }).map(P => { return P.name; });
    if (!names.length) return null;
    const closed = wk.days[i] >= 4;
    return { k: 'wkbear', family: 'Weekly Bearish Screener', icon: '🗓️', name: `Weekly ${names.join(' + ')}`, bias: 'bear', soft: 1,
      why: `weekly close ${wk.c[i].toFixed(1)} < 50-week EMA ${e50[i].toFixed(1)} · weekly RSI ${r[i].toFixed(0)} (bear-market ceiling 53–62)${(e20[i] < e50[i] ? ' · 20W EMA below 50W' : '')}${(r[i] < r[i - 1] ? ' · RSI turning down' : '')}`,
      stage: closed ? 'weekclosed' : 'weekopen' };
  }

  // ---------- 3.01: RSI signals (Wilder RSI 14, playbook rules), strictly Bullish or Bearish ----------
  // Weekly regime from the last 20 weekly RSI values before this week: bull when they stayed ≥ 38 (40–80 range),
  // bear when they stayed ≤ 65 (20–60 range).
  const RSIS = [
    { k: 'rsibulldiv', bias: 'bull', tf: 'D', name: 'Bullish RSI divergence', rule: 'Price makes a lower low while RSI(14) makes a higher low, ideally rising out of 30–40 (earlier low RSI ≤ 40, RSI rising today).' },
    { k: 'rsibuyzone', bias: 'bull', tf: 'W', name: 'Weekly bull support (40–45 buy zone)', rule: 'Bull regime (weekly RSI held 40–80) and weekly RSI back in 40–45, where pullbacks usually bottom. Buy on a weekly hammer, bullish engulfing or morning star.' },
    { k: 'rsiceiling', bias: 'bull', tf: 'W', name: 'Bear ceiling broken (RSI above 60)', rule: 'Weekly RSI closes at 60 or more after staying below 60 for the previous 12 weeks: the bear-market ceiling is broken.' },
    { k: 'rsihealthy', bias: 'bull', tf: 'W', name: 'Healthy uptrend (55–62, rising)', rule: 'Bull regime and weekly RSI 55–62 and higher than last week: add on breakouts above the 20-week EMA.' },
    { k: 'rsibeardiv', bias: 'bear', tf: 'D', name: 'Bearish RSI divergence', rule: 'Price makes a higher high while RSI(14) makes a lower high, rolling over from 60–75+ (earlier high RSI ≥ 60, RSI falling today).' },
    { k: 'rsibearceil', bias: 'bear', tf: 'W', name: 'Weekly bear ceiling (53–62, turning down)', rule: 'Bear regime (weekly RSI held 20–60) and weekly RSI 53–62 and lower than last week: rallies stall here; sell on a shooting star, evening star or bearish engulfing.' },
    { k: 'rsibreakdown', bias: 'bear', tf: 'W', name: 'Bull regime breakdown (below 38)', rule: 'Weekly RSI closes below 38 after holding 40 or more for the previous 12 weeks: the bull-market range has ended.' },
    { k: 'rsitrap', bias: 'bear', tf: 'W', warn: 1, name: '⚠ Oversold trap (bear regime)', rule: 'Bear regime and weekly RSI 20–35: a warning, not a buy. RSI can stay here for months; do not buy single hammers unless a multi-week bullish divergence forms.' }
  ];
  function rsiDiv(b, r, bias) {
    const i = b.c.length - 1;
    let j = -1;
    var k;
    let m = i;
    if (i < 40) return null;
    for (k = i - 30; k <= i - 5; k++) if (j < 0 || (bias === 'bull' ? b.l[k] < b.l[j] : b.h[k] > b.h[j])) j = k;
    for (k = i - 2; k <= i; k++) if (bias === 'bull' ? b.l[k] < b.l[m] : b.h[k] > b.h[m]) m = k; // newest extreme in the last 3 bars
    if (!(fin(r[j]) && fin(r[m]) && fin(r[i]) && fin(r[i - 1]))) return null;
    if (bias === 'bull' && b.l[m] < b.l[j] && r[m] > r[j] && r[j] <= 40 && r[i] > r[i - 1]) return `low ${b.l[j].toFixed(1)} → ${b.l[m].toFixed(1)} · RSI ${r[j].toFixed(0)} → ${r[m].toFixed(0)} · now ${r[i].toFixed(0)}`;
    if (bias === 'bear' && b.h[m] > b.h[j] && r[m] < r[j] && r[j] >= 60 && r[i] < r[i - 1]) return `high ${b.h[j].toFixed(1)} → ${b.h[m].toFixed(1)} · RSI ${r[j].toFixed(0)} → ${r[m].toFixed(0)} · now ${r[i].toFixed(0)}`;
    return null;
  }
  // wr: weekly RSI array (latest last); returns matched RSIS keys for the latest week
  function rsiWeekly(wr) {
    const i = wr.length - 1;
    const x = wr[i];
    const pv = wr[i - 1];
    const hit = [];
    if (!fin(x) || !fin(pv)) return hit;
    const prior = wr.slice(Math.max(0, i - 20), i).filter(fin);
    const p12 = wr.slice(Math.max(0, i - 12), i).filter(fin);
    if (prior.length < 8) return hit;
    const bull = Math.min.apply(null, prior) >= 38;
    const bear = Math.max.apply(null, prior) <= 65;
    if (bull && x >= 40 && x <= 45) hit.push('rsibuyzone');
    if (x >= 60 && p12.length >= 8 && Math.max.apply(null, p12) < 60) hit.push('rsiceiling');
    if (bull && x >= 55 && x <= 62 && x > pv) hit.push('rsihealthy');
    if (bear && x >= 53 && x <= 62 && x < pv) hit.push('rsibearceil');
    if (x < 38 && p12.length >= 8 && Math.min.apply(null, p12) >= 40) hit.push('rsibreakdown');
    if (bear && x >= 20 && x <= 35) hit.push('rsitrap');
    return hit;
  }
  function rsiSignals(b, r) {
    const out = [];
    if (!b || b.c.length < 60) return out;
    r = r || rsiArr(b.c, 14);
    const wk = weekly(b);
    const wr = rsiArr(wk.c, 14);
    const wi = wr.length - 1;
    const open = wk.days[wk.days.length - 1] < 4;
    function add(key, why) { const R = RSIS.filter(x => { return x.k === key; })[0]; out.push({ k: 'rsi', rk: key, family: 'RSI Signals', icon: '📶', name: R.name, bias: R.bias, why: why + ' · ' + R.rule, stage: R.warn ? 'warning' : (R.tf === 'D' ? 'rsid' : (open ? 'rsiwopen' : 'rsiw')), soft: 1 }); }
    const d1 = rsiDiv(b, r, 'bull');if (d1) add('rsibulldiv', d1);
    const d2 = rsiDiv(b, r, 'bear');if (d2) add('rsibeardiv', d2);
    rsiWeekly(wr).forEach(key => { add(key, `weekly RSI ${wr[wi].toFixed(0)} (last week ${wr[wi - 1].toFixed(0)})${(open ? ' · week in progress' : '')}`); });
    return out;
  }


  // ---------- 2.20.0: bar cache helpers + trend summary (Suggestions) ----------
  function cloneBars(b) { if (!b) return null; const o = { ohlc: b.ohlc }; ['t', 'o', 'h', 'l', 'c', 'v', 'real'].forEach(k => { o[k] = (b[k] || []).slice(); }); return o; }
  function lastDay(b) { return b && b.t && b.t.length && b.t[b.t.length - 1] ? istDay(b.t[b.t.length - 1]) : ''; }
  // can a scan use cached bars (fetched today) instead of the network?
  // o: { fetchedDay, today, session, live, force, age, fetchedTs, quoteTs, needAfter }
  // - the bars must be from today's fetch and hold the latest session's candle
  // - market open (live): today's candle must come from a quote in the last 10 min (held stocks: the price refresh
  //   logs it) or bars fetched in the last 30 min; a Rescan (force) never takes the 30-min-old bars
  // - after the close (needAfter = 3:35 pm IST): only bars or a quote from after the close count (the formed candle)
  function cacheUsable(b, o) {
    if (!b || !o || !o.fetchedDay || o.fetchedDay !== o.today) return false;
    const ld = lastDay(b);
    const now = o.now || Date.now();
    if (!ld || ld < o.session) return false;
    if (o.live) return (o.quoteTs > 0 && now - o.quoteTs < 10 * 60000) || (!o.force && o.age < 30 * 60000);
    if (o.needAfter) return o.fetchedTs >= o.needAfter || o.quoteTs >= o.needAfter;
    return true;
  }
  function advice(b) {
    if (!b || b.c.length < 60) return null;
    const c = b.c;
    const i = c.length - 1;
    const last = c[i];
    const d50 = sma(c, 50, i);
    const d200 = sma(c, 200, i);
    const n52 = Math.min(c.length, 250);
    const hi = maxOf(b.h, i - n52 + 1, i);
    const lo = minOf(b.l, i - n52 + 1, i);
    const pos = hi > lo ? (last - lo) / (hi - lo) : NaN;
    const pats = patterns(b);
    const strs = strategies(b);
    const pts = [];
    let bull = 0;
    let bear = 0;
    let hardBear = 0;
    let bearName = '';
    pats.concat(strs).forEach(h => { if (h.soft) return; /* 3.01: single candles / weekly screener do not change the trend verdict */ if (h.bias === 'bull') bull++; else if (h.bias === 'bear') { bear++; if (!h.stage || h.stage !== 'forming') { hardBear++; bearName = bearName || h.name || h.label; } } }); // a setup, or a pattern that has broken down
    const up = fin(d200) && last > d200 && d50 > d200;
    const down = fin(d200) && last < d200 && d50 < d200;
    if (fin(d200)) pts.push((last >= d200 ? 'Above' : 'Below') + ' 200-day average ' + d200.toFixed(1) + ' (' + ((last / d200 - 1) * 100 >= 0 ? '+' : '') + ((last / d200 - 1) * 100).toFixed(1) + '%)');
    else pts.push('Less than 200 days of data: no 200-day average');
    if (fin(d50)) pts.push(`50-day average ${d50.toFixed(1)}${(fin(d200) ? (d50 > d200 ? ' above' : ' below') + ' the 200-day' : '')}`);
    if (fin(pos)) pts.push(`52-week range ${lo.toFixed(1)} – ${hi.toFixed(1)} · at ${Math.round(pos * 100)}% of it`);
    const STG = { indecision: 'indecision', fresh: 'fresh signal', rsid: 'daily RSI', rsiw: 'weekly RSI', rsiwopen: 'weekly RSI, week in progress', warning: 'warning', atlevel: 'at a key level', nolevel: 'not at a key level', confluence: 'confluence', weekclosed: 'week closed', weekopen: 'week in progress' };
    pats.forEach(p => { pts.push((p.k === 'candle' ? 'Candle: ' : p.k === 'rsi' ? 'RSI: ' : 'Pattern: ') + p.name + ' (' + (STG[p.stage] || p.stage) + ')'); });
    strs.forEach(s => { pts.push(`Setup: ${s.label}`); });
    var verdict, why;
    if ((down && (bear > 0 || pos < 0.35)) || (fin(d200) && last < d200 * 0.9) || (hardBear > 0 && bull === 0 && !up)) { verdict = 'Review'; why = down ? 'downtrend (below falling averages)' : (fin(d200) && last < d200 * 0.9 ? 'more than 10% below the 200-day average' : `bearish signal: ${bearName}`); }
    else if (up && bear === 0) { verdict = 'Hold'; why = 'uptrend (above rising averages)'; }
    else { verdict = 'Watch'; why = up ? 'uptrend with a bearish signal' : (down ? 'downtrend, no fresh breakdown' : 'no clear trend'); }
    return { verdict: verdict, why: why, points: pts, d50: d50, d200: d200, pos52: pos, hi52: hi, lo52: lo, price: last, bull: bull, bear: bear };
  }

  // ---------- FII / DII ----------
  function parseFiiDii(text) {
    const j = typeof text === 'string' ? JSON.parse(text) : text;
    const arr = Array.isArray(j) ? j : (j && (j.data || j.fiidii || j.rows)) || [];
    const out = { date: '', fii: null, dii: null };
    arr.forEach(r => {
      const cat = String(r.category || r.Category || '').toUpperCase();
      const x = { buy: num(r.buyValue), sell: num(r.sellValue), net: num(r.netValue) };
      if (!fin(x.net) && fin(x.buy) && fin(x.sell)) x.net = x.buy - x.sell;
      if (!fin(x.net)) return;
      if (/FII|FPI/.test(cat)) out.fii = x; else if (/DII/.test(cat)) out.dii = x;
      if (r.date && !out.date) out.date = String(r.date);
    });
    if (!out.fii && !out.dii) throw new Error('No FII / DII rows');
    return out;
  }
  function parseParticipantOI(text) {
    const lines = String(text || '').split(/\r?\n/).map(s => { return s.trim(); }).filter(Boolean);
    let head = null;
    const out = { asOn: '', rows: {} };
    const m = (lines[0] || '').match(/as on\s+(.+?)\s*"?$/i);if (m) out.asOn = m[1].replace(/"/g, '');
    lines.forEach(ln => {
      const cells = ln.split(',').map(s => { return s.replace(/"/g, '').trim(); });
      if (/client type/i.test(cells[0])) { head = cells; return; }
      if (!head || cells.length < 5) return;
      const row = {}; head.forEach((hd, k) => { if (k) row[hd.toLowerCase().replace(/\s+/g, ' ')] = num(cells[k]); });
      out.rows[cells[0].toUpperCase()] = row;
    });
    const f = out.rows.FII;if (!f) throw new Error('No FII row');
    function g(r, k) { return r[k] || 0; }
    out.fii = {
      idxFutLong: g(f, 'future index long'), idxFutShort: g(f, 'future index short'),
      stkFutLong: g(f, 'future stock long'), stkFutShort: g(f, 'future stock short'),
      idxCallLong: g(f, 'option index call long'), idxCallShort: g(f, 'option index call short'),
      idxPutLong: g(f, 'option index put long'), idxPutShort: g(f, 'option index put short')
    };
    return out;
  }

  const api = { bars: bars, mergeCandles: mergeCandles, lastCandle: lastCandle, istDay: istDay, strategies: strategies, patterns: patterns, CANDLES: CANDLES, candleTest: candleTest, weeklyCandles: weeklyCandles, indSignals: indSignals, INDS: INDS, macd: macdArr, candleHistory: candleHistory, tallyHistory: tallyHistory, weekly: weekly, weeklyBear: weeklyBear, avwap: avwap, RSIS: RSIS, rsiSignals: rsiSignals, rsiWeekly: rsiWeekly, rsiDiv: rsiDiv, cloneBars: cloneBars, lastDay: lastDay, cacheUsable: cacheUsable, advice: advice, STRATS: STRATS, PATTERNS: PATTERNS, parseFiiDii: parseFiiDii, parseParticipantOI: parseParticipantOI, _ema: emaArr, _rsi: rsiArr };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Signals = api;
}))(typeof window !== 'undefined' ? window : this);
