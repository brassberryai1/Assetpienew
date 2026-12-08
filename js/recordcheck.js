/* Dugar MarketView 4.06 - Check & fix records. Pure helpers, browser (window.RecordCheck) and Node (module.exports).
 *   scan(S, ctx)  -> [{ key, kind, hid, title, detail, fix, auto }]  every record problem found, one per fix
 *       kind: 'mf'     a mutual fund saved as a share          -> moves to Mutual funds   (ctx.MFC.stockIsMf / toMf)
 *             'sgb'    a Sovereign Gold Bond saved as a share  -> moves to SGBs           (ctx.C.debtKind / toDebt)
 *             'sym'    share with an ISIN but no NSE symbol     -> symbol from ctx.isinNse
 *             'isin'   share with an NSE symbol but no ISIN     -> ISIN from ctx.isinNse (reverse)
 *             'mfcode' fund without an AMFI scheme code         -> code from ctx.mfByIsin(isin) / ctx.mfByName(name)
 *             'bse'    share without a BSE code                 -> looked up online after Apply (auto: false)
 *             'noprice' / 'nocost'  rows with no price or no buy cost -> shown only, edit by hand (fix: null)
 *   apply(S, items, ctx) -> { done: n, online: [hid] }  applies only the items passed in (the ticked ones)
 */
((root => {
  'use strict';
  function num(v) { const n = +v; return isFinite(n) ? n : 0; }
  function up(s) { return String(s || '').trim().toUpperCase(); }
  function okIsin(s) { return /^IN[A-Z0-9]{9}\d$/.test(up(s)); }
  function sym(s) { return up(s).replace(/\s+/g, '').replace(/^(NSE|BSE):/, '').replace(/\.(NS|BO)$/, '').replace(/-(EQ|BE)$/, ''); }
  function isOpen(h) {
    if (!h || h.closedDate || h.status === 'unlisted' || h.status === 'delisted') return false;
    if (/redeem|closed|sold/i.test(String(h.fdStatus || h.debtStatus || ''))) return false;
    if (h.type === 'mf') return num(h.units) > 0 || (!('units' in h) && num(h.invested) > 0);
    if ('qty' in h) return num(h.qty) > 0;
    return true;
  }
  // 4.09: broker short codes for funds (Angel One: HDFCMIDCAPDGR, PPFASFLEXICAP, HDFCPHARMAHEALTHCARE...): AMC prefix +
  // a fund word or a Direct/Regular-Growth tail, and not a known NSE share symbol
  const AMC = ['ADITYABIRLA', 'ABSL', 'AXIS', 'BAJAJ', 'BANDHAN', 'BARODA', 'CANARA', 'DSP', 'EDELWEISS', 'FRANKLIN', 'GROWW', 'HDFC', 'HSBC', 'ICICI', 'IDFC', 'INVESCO', 'ITI', 'JM', 'KOTAK', 'LIC', 'MAHINDRA', 'MIRAE', 'MOTILAL', 'NAVI', 'NIPPON', 'PARAG', 'PGIM', 'PPFAS', 'QUANT', 'QUANTUM', 'SAMCO', 'SBI', 'SUNDARAM', 'TATA', 'UNION', 'UTI', 'WHITEOAK', 'ZERODHA', 'HELIOS', 'OLDBRIDGE', 'TRUST'];
  const WORDS = [['MIDCAP', 'Mid Cap'], ['SMALLCAP', 'Small Cap'], ['LARGECAP', 'Large Cap'], ['LARGEANDMIDCAP', 'Large and Mid Cap'], ['FLEXICAP', 'Flexi Cap'], ['MULTICAP', 'Multi Cap'], ['FOCUSED', 'Focused'], ['BLUECHIP', 'Bluechip'], ['PHARMA', 'Pharma'], ['HEALTHCARE', 'Healthcare'], ['HEALTH', 'Health'], ['DEFENCE', 'Defence'], ['INFRA', 'Infrastructure'], ['BANKING', 'Banking'], ['TECHNOLOGY', 'Technology'], ['BALANCED', 'Balanced'], ['ADVANTAGE', 'Advantage'], ['HYBRID', 'Hybrid'], ['EQUITY', 'Equity'], ['LIQUID', 'Liquid'], ['ELSS', 'ELSS'], ['TAXSAVER', 'Tax Saver'], ['VALUE', 'Value'], ['CONTRA', 'Contra'], ['DIVIDENDYIELD', 'Dividend Yield'], ['ARBITRAGE', 'Arbitrage'], ['GILT', 'Gilt'], ['CORPORATEBOND', 'Corporate Bond'], ['SHORTTERM', 'Short Term'], ['OPPORTUNITIES', 'Opportunities'], ['CONSUMPTION', 'Consumption'], ['MANUFACTURING', 'Manufacturing'], ['BUSINESSCYCLE', 'Business Cycle'], ['MOMENTUM', 'Momentum'], ['INDEX', 'Index'], ['PRUDENTIAL', 'Prudential'], ['TOP100', 'Top 100'], ['FUND', 'Fund'], ['AND', 'and'], ['HE', 'Healthcare']];
  const TAIL = /(DGR|DG|DIRGR|DIRG|DIRECTGROWTH|DIRECT|RGR|REGGR|REGULARGROWTH|GR|GROWTH|IDCW|DIR)$/;
  function shortMfName(s) {
    s = sym(s);if (!s || /[^A-Z0-9&]/.test(s) || /(BEES|ETF|NIFTY|SENSEX|GOLD|SILVER|IETF|LIQ)/.test(s) && !/LIQUID/.test(s)) return '';
    const amc = AMC.filter(a => { return s.indexOf(a) === 0; }).sort((a, b) => { return b.length - a.length; })[0];
    if (!amc) return '';
    let rest = s.slice(amc.length);
    let tail = '';
    const m = rest.match(TAIL);
    if (m && rest.length > m[0].length) { tail = m[0]; rest = rest.slice(0, -tail.length); }
    let parts = [];
    let found = 0;
    while (rest) {
      const w = WORDS.filter(x => { return rest.indexOf(x[0]) === 0; }).sort((a, b) => { return b[0].length - a[0].length; })[0];
      if (w) { if (w[0] !== 'AND' && w[0] !== 'HE' && w[0] !== 'PRUDENTIAL') found++; parts.push(w[1]); rest = rest.slice(w[0].length); }
      else { parts.push(rest.charAt(0) + rest.slice(1).toLowerCase()); rest = ''; }
    }
    if (!found && !tail) return '';
    const t = /^D/.test(tail) ? 'Direct Growth' : /^R/.test(tail) ? 'Regular Growth' : tail === 'IDCW' ? 'IDCW' : tail ? 'Growth' : '';
    let nm = (amc === 'ICICI' ? 'ICICI Prudential' : amc === 'PPFAS' || amc === 'PARAG' ? 'Parag Parikh' : amc.charAt(0) + amc.slice(1).toLowerCase().replace(/^dfc$|^bi$|^sbc$/, x => { return x.toUpperCase(); }));
    if (/^(HDFC|SBI|HSBC|DSP|UTI|LIC|ITI|JM|PGIM|IDFC|ABSL)$/.test(amc)) nm = amc;
    parts = parts.filter(p => { return !(amc === 'ICICI' && p === 'Prudential'); });
    return (nm + ' ' + parts.join(' ') + (t ? ` ${t}` : '')).replace(/\s+/g, ' ').trim();
  }
  function isGovBond(h) {
    const s = sym(h.symbol);
    const n = up(h.name);
    const i = up(h.isin);
    if (/^IN[E9][A-Z0-9]{4}0[1-6]/.test(i)) return false;
    return /^(GOI|GSEC|G-SEC|SDL|TBILL|T-BILL)\b/.test(s) || /^(GOI|GSEC|G-SEC|SDL|T-?BILL)\b/.test(n) && (!s || s === n.replace(/\s+/g, ''));
  }
  function label(h) { return String(h.name || h.symbol || h.isin || h.schemeCode || 'Holding').trim(); }
  let revCache = null;
  let revSrc = null;
  function reverse(map) {
    if (revSrc === map && revCache) return revCache;
    const r = {}; Object.keys(map || {}).forEach(i => { const s = map[i]; if (s && !r[s]) r[s] = i; });
    revSrc = map; revCache = r; return r;
  }

  function scan(S, ctx) {
    ctx = ctx || {};
    const C = ctx.C;
    const MFC = ctx.MFC;
    const map = ctx.isinNse || {};
    const rev = reverse(map);
    const out = [];
    const folder = ctx.folder || (() => { return ''; });
    (S && S.holdings || []).forEach(h => {
      if (!isOpen(h)) return;
      const nm = label(h);
      const where = folder(h.memberId);
      const base = { hid: h.id, name: nm, where: where };
      function add(kind, title, detail, fix, auto) { out.push(Object.assign({ key: kind + ':' + h.id, kind: kind, title: title, detail: detail, fix: fix, auto: auto !== false }, base)); }
      if (h.type === 'stock') {
        if (MFC && MFC.stockIsMf && MFC.stockIsMf(h, ctx.listed)) { add('mf', nm + ' is a mutual fund saved as a share', `Move to Mutual funds (units ${num(h.qty)})`, 'Move to Mutual funds'); return; }
        const sn = shortMfName(h.symbol) || shortMfName(String(h.name || '').replace(/\s+/g, ''));
        if (sn && !rev[sym(h.symbol)] && !(ctx.listed && ctx.listed(h) && ctx.livePrice !== false)) { add('mf', nm + ' looks like a mutual fund saved as a share', `Move to Mutual funds as “${sn}” (units ${num(h.qty)})`, 'Move to Mutual funds'); return; }
        // 4.10: a bare "GOI" row (Angel One's name for a Sovereign Gold Bond) or a GOI row with GOLD / SGB in it -> SGBs
        if (isGovBond(h) && !rev[sym(h.symbol)] && (/^GOI$/.test(sym(h.symbol) || up(h.name).replace(/\s+/g, '')) && (!h.name || /^GOI$/.test(up(h.name).replace(/\s+/g, ''))) || /GOLD|SGB/.test(up(h.name) + ' ' + up(h.symbol)))) { add('sgb', nm + ' is a Sovereign Gold Bond saved as a share', `Move to SGBs (${num(h.qty)} units)`, 'Move to SGBs'); return; }
        if (isGovBond(h) && !rev[sym(h.symbol)] && !(C && C.debtKind && C.debtKind(h) === 'sgb')) { add('bond', nm + ' is a government bond saved as a share', `Move to Bonds (${num(h.qty)} units)`, 'Move to Bonds'); return; }
        if (C && C.debtKind && C.debtKind(h) === 'sgb') { add('sgb', nm + ' is a Sovereign Gold Bond saved as a share', `Move to SGBs (${num(h.qty)} units)`, 'Move to SGBs'); return; }
        const s = sym(h.symbol);
        const i = up(h.isin);
        if (okIsin(i) && map[i] && (!s || s === i || s !== map[i] && !rev[s] && !/^\d{6}$/.test(s))) add('sym', nm + ': NSE symbol missing', `ISIN ${i} → NSE ${map[i]}`, `Set NSE symbol ${map[i]}`);
        else if (!okIsin(i) && s && rev[s]) add('isin', nm + ': ISIN missing', `NSE ${s} → ISIN ${rev[s]}`, `Set ISIN ${rev[s]}`);
        if (!/^\d{6}$/.test(String(h.bseCode || '').trim()) && (okIsin(i) || s)) add('bse', nm + ': BSE code missing', 'Looked up online after Apply', 'Find BSE code online', false);
        if (!(num(h.avgPrice) > 0) && !(num(h.invested) > 0)) add('nocost', nm + ': no buy price', 'Add the buy price by hand (Edit)', null);
        if (!(num(h.lastPrice) > 0) && !(num(h.manualPrice) > 0) && !s && !okIsin(i)) add('noprice', nm + ': no price source', 'No symbol or ISIN to price it', null);
      } else if (h.type === 'other' && h.subtype === 'bond' && /^GOI$/.test(up(h.name || h.symbol).replace(/\s+/g, ''))) {
        add('sgb', nm + ' is a Sovereign Gold Bond saved as a bond', `Move to SGBs (${num(h.qty)} units)`, 'Move to SGBs');
      } else if (h.type === 'other' && h.subtype === 'sgb') {
        const g = num(h.qty);
        const val = num(h.currentValue) || g * (num(h.manualPrice) || num(h.lastPrice));
        if (!(g > 0)) add('nocost', nm + ': grams missing', 'Enter the grams (1 SGB unit = 1 g) by Edit', null);
        else if (val > 0 && (val / g < 5000 || val / g > 40000)) add('nocost', nm + ': grams look wrong (' + g + ' g)', `Value ₹${Math.round(val)} = ₹${Math.round(val / g)} a gram. Check the grams by Edit`, null);
        if (!(num(h.issuePrice) > 0) && !(num(h.avgPrice) > 0) && !(num(h.invested) > 0)) add('nocost', nm + ': no issue price', 'Add the issue price per gram by Edit', null);
      } else if (h.type === 'mf') {
        if (!String(h.schemeCode || '').trim()) {
          const hit = (okIsin(h.isin) && ctx.mfByIsin ? ctx.mfByIsin(h.isin) : null) || (ctx.mfByName ? ctx.mfByName(h.name) : null);
          if (hit) add('mfcode', nm + ': AMFI scheme code missing', `Code ${hit.schemeCode} · ${hit.schemeName}`, `Set code ${hit.schemeCode}`);
          else add('mfcode', nm + ': AMFI scheme code missing', 'No match in the fund list. Use Find codes in Mutual funds', null);
        }
        if (!(num(h.invested) > 0)) add('nocost', nm + ': no invested amount', 'Add the invested amount by hand (Edit)', null);
      }
    });
    return out;
  }

  function apply(S, items, ctx) {
    ctx = ctx || {};
    const C = ctx.C;
    const MFC = ctx.MFC;
    const map = ctx.isinNse || {};
    const rev = reverse(map);
    const res = { done: 0, online: [], moved: [] };
    items.forEach(it => {
      if (!it.fix) return;
      let idx = -1; (S.holdings || []).some((x, i) => { if (x.id === it.hid) { idx = i; return true; } return false; });
      if (idx < 0) return;
      const h = S.holdings[idx];
      if (it.kind === 'mf' && h.type === 'stock' && MFC && MFC.toMf) {
        res.moved.push(JSON.parse(JSON.stringify(h)));
        const m = MFC.toMf(h, ctx.mfMap || {});
        const sn2 = shortMfName(h.symbol) || shortMfName(String(h.name || '').replace(/\s+/g, ''));
        if (sn2 && (!m.name || m.name.replace(/\s+/g, '').toUpperCase() === sym(h.symbol))) m.name = sn2;
        if (!(m.invested > 0) && num(h.invested) > 0) m.invested = num(h.invested);
        if (!m.schemeCode) { const hit = (okIsin(m.isin) && ctx.mfByIsin ? ctx.mfByIsin(m.isin) : null) || (ctx.mfByName ? ctx.mfByName(m.name) : null); if (hit) { m.schemeCode = String(hit.schemeCode); if (!m.name || m.name.length < 6) m.name = hit.schemeName; } }
        S.holdings[idx] = m;res.done++;
      } else if (it.kind === 'sgb' && (h.type === 'stock' || h.type === 'other' && h.subtype === 'bond') && C && C.toDebt) { if (C.toDebt(h, 'sgb')) res.done++; }
      else if (it.kind === 'bond' && h.type === 'stock' && C && C.toDebt) { if (C.toDebt(h, 'bond')) res.done++; }
      else if (it.kind === 'sym' && map[up(h.isin)]) { h.symbol = map[up(h.isin)]; if (!h.exchange) h.exchange = 'NSE'; res.done++; }
      else if (it.kind === 'isin' && rev[sym(h.symbol)]) { h.isin = rev[sym(h.symbol)]; res.done++; }
      else if (it.kind === 'mfcode' && h.type === 'mf') {
        const f = (okIsin(h.isin) && ctx.mfByIsin ? ctx.mfByIsin(h.isin) : null) || (ctx.mfByName ? ctx.mfByName(h.name) : null);
        if (f) { h.schemeCode = String(f.schemeCode); if (!h.name || h.name.length < 6) h.name = f.schemeName; res.done++; }
      } else if (it.kind === 'bse') res.online.push(h.id);
    });
    return res;
  }

  const api = { scan: scan, apply: apply, shortMfName: shortMfName, isGovBond: isGovBond };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.RecordCheck = api;
}))(typeof window !== 'undefined' ? window : globalThis);
