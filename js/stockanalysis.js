/* Daily-price indicators and public Screener fundamentals for Stock Analysis. */
((root => {
  'use strict';

  function finite(n) { return typeof n === 'number' && isFinite(n); }
  function number(s) {
    const n = parseFloat(String(s || '').replace(/,/g, '').replace(/%$/, '').trim());
    return isFinite(n) ? n : NaN;
  }
  function parseChart(input) {
    const j = typeof input === 'string' ? JSON.parse(input) : input;
    const r = j && j.chart && j.chart.result && j.chart.result[0];
    if (!r) throw new Error((j && j.chart && j.chart.error && j.chart.error.description) || 'No chart data');
    const m = r.meta || {};
    const q = r.indicators && r.indicators.quote && r.indicators.quote[0] || {};
    const ts = r.timestamp || [];
    const bars = [];
    for (let i = 0; i < ts.length; i++) {
      const b = { time: ts[i] * 1000, open: q.open && q.open[i], high: q.high && q.high[i], low: q.low && q.low[i], close: q.close && q.close[i] };
      if (!finite(b.time) || !finite(b.open) || !finite(b.high) || !finite(b.low) || !finite(b.close)) continue;
      if (b.open <= 0 || b.close <= 0 || b.high < b.low) continue;
      bars.push(b);
    }
    if (!bars.length) throw new Error('No complete daily candles in chart data');
    return { symbol: m.symbol || '', name: m.longName || m.shortName || m.symbol || '', currency: m.currency || '', price: finite(m.regularMarketPrice) ? m.regularMarketPrice : bars[bars.length - 1].close, time: finite(m.regularMarketTime) ? m.regularMarketTime * 1000 : bars[bars.length - 1].time, bars: bars };
  }
  function sma(values, period) {
    const out = [];
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
      sum += values[i];
      if (i >= period) sum -= values[i - period];
      out.push(i >= period - 1 ? sum / period : NaN);
    }
    return out;
  }
  function rsi(values, period) {
    if (values.length <= period) return NaN;
    let gain = 0;
    let loss = 0;
    var i;
    for (i = 1; i <= period; i++) {
      var d = values[i] - values[i - 1];
      gain += Math.max(0, d); loss += Math.max(0, -d);
    }
    let avgGain = gain / period;
    let avgLoss = loss / period;
    for (i = period + 1; i < values.length; i++) {
      d = values[i] - values[i - 1];
      avgGain = (avgGain * (period - 1) + Math.max(0, d)) / period;
      avgLoss = (avgLoss * (period - 1) + Math.max(0, -d)) / period;
    }
    return avgLoss === 0 ? (avgGain === 0 ? 50 : 100) : 100 - 100 / (1 + avgGain / avgLoss);
  }
  function isoWeek(time) {
    const d = new Date(time);
    const day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    const year = d.getUTCFullYear();
    const start = new Date(Date.UTC(year, 0, 1));
    return year + '-' + Math.ceil((((d - start) / 86400000) + 1) / 7);
  }
  function weeklyCloses(bars) {
    const out = [];
    let key = '';
    bars.forEach(b => {
      const k = isoWeek(b.time);
      if (k !== key) { out.push(b.close); key = k; }
      else out[out.length - 1] = b.close;
    });
    return out;
  }
  function candlePatterns(bars, support, resistance) {
    const n = bars.length;
    const c = bars[n - 1];
    const p = bars[n - 2];
    const p2 = bars[n - 3];
    const out = [];
    if (!c || !p) return out;
    const range = c.high - c.low;
    const body = Math.abs(c.close - c.open);
    const upper = c.high - Math.max(c.open, c.close);
    const lower = Math.min(c.open, c.close) - c.low;
    const up = c.close >= c.open;
    const prevDown = p.close < p.open;
    const prevUp = p.close > p.open;
    const nearSupport = finite(support) && c.low <= support * 1.03;
    const nearResistance = finite(resistance) && c.high >= resistance * .97;
    function add(name, side, level) { out.push({ name: name, side: side, level: level }); }
    if (range > 0 && body / range <= .1) add('Doji', 'neutral', nearSupport ? 'support' : (nearResistance ? 'resistance' : ''));
    if (prevDown && up && c.open <= p.close && c.close >= p.open) add('Bullish engulfing', 'bullish', nearSupport ? 'support' : '');
    if (prevUp && !up && c.open >= p.close && c.close <= p.open) add('Bearish engulfing', 'bearish', nearResistance ? 'resistance' : '');
    if (range > 0 && body > 0 && lower >= body * 2 && upper <= body * .8 && nearSupport) add('Hammer near support', 'bullish', 'support');
    if (range > 0 && body > 0 && upper >= body * 2 && lower <= body * .8 && nearResistance) add('Shooting star near resistance', 'bearish', 'resistance');
    if (p2) {
      const p2body = Math.abs(p2.close - p2.open);
      const pbody = Math.abs(p.close - p.open);
      const smallMiddle = pbody <= p2body * .5;
      if (p2.close < p2.open && smallMiddle && up && c.close > (p2.open + p2.close) / 2) add('Morning star', 'bullish', nearSupport ? 'support' : '');
      if (p2.close > p2.open && smallMiddle && !up && c.close < (p2.open + p2.close) / 2) add('Evening star', 'bearish', nearResistance ? 'resistance' : '');
    }
    return out;
  }
  function analyzeChart(input) {
    const data = parseChart(input);
    const bars = data.bars;
    const closes = bars.map(b => { return b.close; });
    const ma20s = sma(closes, 20);
    const ma50s = sma(closes, 50);
    const ma200s = sma(closes, 200);
    const last = bars.length - 1;
    const price = data.price;
    const ma20 = ma20s[last];
    const ma50 = ma50s[last];
    const ma200 = ma200s[last];
    const alignment = finite(ma200) && price > ma20 && ma20 > ma50 && ma50 > ma200 ? 'Bullish' :
      (finite(ma200) && price < ma20 && ma20 < ma50 && ma50 < ma200 ? 'Bearish' : 'Mixed');
    let cross = '';
    for (let i = Math.max(1, last - 20); i <= last; i++) {
      if (!finite(ma50s[i - 1]) || !finite(ma200s[i - 1]) || !finite(ma50s[i]) || !finite(ma200s[i])) continue;
      if (ma50s[i - 1] <= ma200s[i - 1] && ma50s[i] > ma200s[i]) cross = 'Golden cross within the last 20 sessions';
      if (ma50s[i - 1] >= ma200s[i - 1] && ma50s[i] < ma200s[i]) cross = 'Death cross within the last 20 sessions';
    }
    const recent = bars.slice(Math.max(0, last - 20), last);
    const support = recent.length ? Math.min.apply(null, recent.map(b => { return b.low; })) : NaN;
    const resistance = recent.length ? Math.max.apply(null, recent.map(b => { return b.high; })) : NaN;
    const dailyRsi = rsi(closes, 14);
    const weeklyRsi = rsi(weeklyCloses(bars), 14);
    const twentyMove = closes.length > 20 ? price / closes[closes.length - 21] - 1 : NaN;
    return {
      symbol: data.symbol, name: data.name, currency: data.currency, price: price, time: data.time,
      bars: bars, ma20: ma20, ma50: ma50, ma200: ma200, alignment: alignment, cross: cross,
      dailyRsi: dailyRsi, weeklyRsi: weeklyRsi, support: support, resistance: resistance,
      patterns: candlePatterns(bars, support, resistance), twentyMove: twentyMove
    };
  }
  function screenerText(input) {
    const text = String(input || '');
    if (!/<[a-z][\s\S]*>/i.test(text)) return text;
    return text
      .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, ' ')
      .replace(/<(?:br|\/p|\/div|\/li|\/tr|\/h[1-6]|\/section|\/article|\/ul|\/ol)\b[^>]*>/gi, '\n')
      .replace(/<(?:td|th)\b[^>]*>/gi, '|')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;|&#160;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");
  }
  function pipeCells(line) {
    const cells = line.split('|').map(v => { return v.trim(); });
    if (cells[0] === '') cells.shift();
    if (cells[cells.length - 1] === '') cells.pop();
    return cells;
  }
  function parseFundamentals(text) {
    text = screenerText(text);
    const lines = text.split(/\r?\n/);
    const peMatch = text.match(/\bStock P\/E\s+([\d,]+(?:\.\d+)?)/i);
    const eps = [];
    for (let i = 0; i < lines.length; i++) {
      if (!/\|\s*EPS in Rs\s*\|/i.test(lines[i])) continue;
      const row = pipeCells(lines[i]);
      for (let j = i - 1; j >= Math.max(0, i - 4); j--) {
        const dates = pipeCells(lines[j]);
        if (dates.length !== row.length || dates.filter(v => { return /^Mar \d{4}$/.test(v); }).length < 3 || dates.some(v => { return /^(Sep|Jun|Dec) \d{4}$/.test(v); })) continue;
        dates.forEach((label, k) => {
          const m = label.match(/^Mar (\d{4})$/);
          const v = number(row[k]);
          if (m && finite(v) && v > 0) eps.push({ year: +m[1], value: v });
        });
        break;
      }
      if (eps.length) break;
    }
    function lineValue(pattern) {
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].replace(/^\s*\|+|\|+\s*$/g, '').trim();
        if (!pattern.test(line)) continue;
        const parts = line.split('|').map(v => { return v.trim(); }).filter(Boolean);
        for (let j = parts.length - 1; j >= 0; j--) {
          const m = parts[j].match(/[-+]?(?:₹|Rs\.?)?\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:Cr|Crore|Lakh|%))?/i);
          if (m) return m[0].trim();
        }
        const rest = line.replace(pattern, '').trim();
        if (rest) {
          const mr = rest.match(/[-+]?(?:₹|Rs\.?)?\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:Cr|Crore|Lakh|%))?/i);
          if (mr) return mr[0].trim();
        }
      }
      return '';
    }
    function field(pattern) {
      const v = lineValue(pattern);
      return v ? v : '';
    }
    let epsGrowth = '';
    if (eps.length >= 2) {
      const first = eps[0].value;
      const latest = eps[eps.length - 1].value;
      if (first > 0 && latest > 0) epsGrowth = ((Math.pow(latest / first, 1 / (eps.length - 1)) - 1) * 100).toFixed(1) + '%';
    }
    return {
      pe: peMatch ? number(peMatch[1]) : NaN, eps: eps,
      fields: {
        marketCap: field(/market cap/i), bookValue: field(/book value/i), highLow: field(/high\s*\/\s*low|52 week high|52 week low/i),
        dividendYield: field(/dividend yield/i), faceValue: field(/face value/i), roce: field(/\broce\b/i),
        roe: field(/\broe\b/i), epsLastYear: eps.length > 1 ? eps[eps.length - 2].value : '', epsGrowth5y: epsGrowth,
        grahamNumber: field(/graham number/i), debtEquity: field(/debt to equity|debt-equity/i),
        industryPe: field(/industry pe/i), promoterHolding: field(/promoter holding/i),
        fiiHolding: field(/(?:fii|fpi) holding/i), diiHolding: field(/dii holding/i)
      }
    };
  }
  function historicalPeAverage(fundamentals, bars, now) {
    const year = new Date(now || Date.now()).getUTCFullYear();
    const rows = [];
    (fundamentals.eps || []).forEach(e => {
      if (e.year < year - 4 || e.year > year) return;
      const target = Date.UTC(e.year, 2, 31);
      let best = null;
      let delta = Infinity;
      bars.forEach(b => {
        const d = Math.abs(b.time - target);
        if (d < delta) { delta = d; best = b; }
      });
      if (best && delta <= 8 * 86400000 && e.value > 0) rows.push({ year: e.year, pe: best.close / e.value });
    });
    return rows.length >= 3 ? { average: rows.reduce((s, r) => { return s + r.pe; }, 0) / rows.length, years: rows } : null;
  }
  function hasHistoricalPeAverage(fundamentals) {
    return !!(fundamentals && fundamentals.peHistory && finite(fundamentals.peHistory.average));
  }
  function scoreLabel(score) {
    if (!finite(score) || score < 0 || score > 9 || Math.floor(score) !== score) return '';
    return score >= 7 ? 'Strong fundamentals' : (score >= 4 ? 'Average / stable' : 'Weak fundamentals');
  }

  const api = { parseChart: parseChart, analyzeChart: analyzeChart, parseFundamentals: parseFundamentals, historicalPeAverage: historicalPeAverage, hasHistoricalPeAverage: hasHistoricalPeAverage, scoreLabel: scoreLabel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.StockAnalysis = api;
}))(typeof window !== 'undefined' ? window : null);
