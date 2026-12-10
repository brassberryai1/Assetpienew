/* MarketView · Home (dashboard): summary, report data (events, stats, shareholding), indices, sector / allocation, market cap, returns, heatmaps, hero banner
 * Split from the old single js/app.js in 3.13. Classic script: its top-level functions and variables are globals shared with
 * the other js/app/*.js files (load order is in index.html; screens marked "on demand" are loaded by js/app/lazy.js). */
'use strict';
// ---------------- dashboard ----------------
// 6.02: big round day P&L dial, shown only by Layout = Dial (css/layout-dial.css hides it otherwise). Green for a gain, red for a loss.
function dialIdxHtml() {
  try {
    return [1, 0].map(i => { const f = heroFaceInner(HERO_TICK[i]); return `<span class="di-tile ${f.cls}"><small>${esc(HERO_TICK[i][1])}</small><b>${esc(f.price || '-')}</b><em>${esc(f.short || '')}</em></span>`; }).join('');
  } catch (e) { return ''; }
}
// 6.03: the Dial layout shows NIFTY 50 (price, change, last-session trend chart behind, green up / red down). The P&L spans stay for the other layouts.
function dialNifty() {
  let f = null; try { f = heroFaceInner(HERO_TICK[0]); } catch (e) { }
  const has = !!(f && f.price);
  const dir = has ? (f.cls === 'up' ? 'up' : f.cls === 'dn' ? 'dn' : '') : '';
  const q = (typeof heroTickQuote === 'function') ? heroTickQuote('^NSEI') : null;
  const pct = q && isFinite(q.pct) ? q.pct : NaN;
  let chart = ''; try { chart = heroChartSvg().replace(/mhFill/g, 'ddFill'); } catch (e) { }
  return { has, dir, f, pct, chart };
}
function dialSessionLabel() {
  try { const sd = heroData()['^NSEI']; if (!sd || !sd.day) return ''; return HeroChart.sessionLabel(sd, C.isMarketOpen() && sd.day === HeroChart.istKey(Date.now())); } catch (e) { return ''; }
}
function dialHeroHtml(t) {
  const up = (t.dayChange || 0) >= 0;
  const n = dialNifty();
  const mk = n.dir || (up ? 'up' : 'dn');
  const pctv = isFinite(n.pct) ? n.pct : (t.dayChangePct || 0);
  const g = Math.max(4, Math.min(100, Math.round(50 + pctv * 50 / 3)));
  const pl = `Your ${esc(dayWord(true))}: ${sgn(t.dayChange, C.fmtShort)} (${C.fmtPct(t.dayChangePct)})`;
  return `<div class="dial-hero span2 ${up ? 'up' : 'down'} mk-${mk}" style="--g:${g}" aria-label="Today's profit and loss"><div class="dial-disc"><span class="dd-chart" aria-hidden="true">${n.chart}</span><span class="dd-clock"><b>${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })}</b><small>${C.isMarketOpen() ? 'open' : 'closed'}</small></span><span class="dd-nifty"><small class="dn-lbl">NIFTY 50</small><small class="dn-day">${esc(dialSessionLabel())}</small><b class="dn-price">${n.has ? esc(n.f.price) : '--'}</b><span class="dn-chg">${n.has ? esc(n.f.chg || n.f.short || '') : 'Waiting for index data'}</span><small class="dn-pl">${pl}</small></span><span class="dd-txt"><small class="dd-lbl">${esc(dayWord())}</small><b class="dd-big">${sgn(t.dayChange, C.fmtShort)}</b><span class="dd-pct">${up ? '\u25B2' : '\u25BC'} ${C.fmtPct(t.dayChangePct)}</span><small class="dd-nw">Net worth ${C.fmtShort(t.value)}</small></span><span class="dd-date"><b>${new Date().getDate()}</b><small>${new Date().toLocaleDateString('en-IN', { month: 'long' })}</small></span></div><div class="dial-idx">${dialIdxHtml()}</div></div>`;
}
// keep the dial's Nifty and chart fresh when hero data arrives (called from heroPaint)
function dialPaint() {
  const d = document.querySelector('.dial-hero'); if (!d) return;
  const n = dialNifty();
  const c = d.querySelector('.dd-chart'); if (c && n.chart && c.innerHTML !== n.chart) c.innerHTML = n.chart;
  const nf = d.querySelector('.dd-nifty');
  const dy = d.querySelector('.dn-day'); if (dy) dy.textContent = dialSessionLabel();
  if (nf && n.has) { const p = nf.querySelector('.dn-price'), g = nf.querySelector('.dn-chg'); if (p) p.textContent = n.f.price; if (g) g.textContent = n.f.chg || n.f.short || ''; }
  if (n.dir) { d.classList.toggle('mk-up', n.dir === 'up'); d.classList.toggle('mk-dn', n.dir === 'dn'); }
  if (isFinite(n.pct)) d.style.setProperty('--g', String(Math.max(4, Math.min(100, Math.round(50 + n.pct * 50 / 3)))));
}

// 6.10: NIFTY 50 semicircle gauge + first goal's progress ring on Home. Only the six 6.10 themes display .mvn (CSS);
// both parts fail soft: no live index quote means no gauge, no saved goal means no ring, neither means no card.
function mvnSemi(p) {
  const c = 60, R = 46, a = Math.PI * Math.max(0, Math.min(1, p));
  const pt = t => { return [c - R * Math.cos(Math.PI * t), c - R * Math.sin(Math.PI * t)]; };
  const A = pt(0), B = pt(1), M = pt(Math.max(0, Math.min(1, p)));
  const nx = c - (R - 11) * Math.cos(a), ny = c - (R - 11) * Math.sin(a);
  return `<svg class="mvn-semi" width="120" height="70" viewBox="0 0 120 70" aria-hidden="true"><path d="M${A[0].toFixed(1)} ${A[1].toFixed(1)} A${R} ${R} 0 0 1 ${B[0].toFixed(1)} ${B[1].toFixed(1)}" fill="none" stroke="var(--card2)" stroke-width="10" stroke-linecap="round"/><path d="M${A[0].toFixed(1)} ${A[1].toFixed(1)} A${R} ${R} 0 0 1 ${M[0].toFixed(1)} ${M[1].toFixed(1)}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round"/><line x1="${c}" y1="${c}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="var(--text)" stroke-width="2.4" stroke-linecap="round"/><circle cx="${c}" cy="${c}" r="4.4" fill="var(--text)"/></svg>`;
}
function mvnRingSvg(p) {
  const r = 30, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, p)));
  return `<svg class="mvn-ring" width="72" height="72" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="${r}" fill="none" stroke="var(--card2)" stroke-width="8"/><circle cx="36" cy="36" r="${r}" fill="none" stroke="var(--accent)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 36 36)"/></svg>`;
}
function mvnExtrasHtml(t) {
  let gauge = '', ring = '';
  try {
    const n = dialNifty();
    if (n.has && isFinite(n.pct)) gauge = `<div class="mvn-half"><small>NIFTY 50 · ${esc(dayWord(true))}</small>${mvnSemi(0.5 + n.pct / 6)}<b>${esc(n.f.price)}</b><span class="${n.pct >= 0 ? 'gain' : 'loss'}">${C.fmtPct(n.pct)}</span></div>`;
  } catch (e) { }
  try {
    const goals = (S.settings && S.settings.v5 && S.settings.v5.goals) || [];
    const g0 = goals.filter(g => { return g && +g.target > 0; })[0];
    if (g0) {
      const p = t.value / (+g0.target);
      ring = `<div class="mvn-half"><small>${esc(g0.name || 'Goal')}</small>${mvnRingSvg(p)}<b>${Math.round(Math.max(0, Math.min(1, p)) * 100)}%</b><span class="muted">${C.fmtShort(t.value)} of ${C.fmtShort(+g0.target)}</span></div>`;
    }
  } catch (e) { }
  if (!gauge && !ring) return '';
  return `<div class="card mvn span2">${gauge}${ring}</div>`;
}
function renderDashboard(el) {
  const t = summarizeForRender(scopeOpts());
  const sc = scopeColor();
  let h = `<div class="dgrid">${dialHeroHtml(t)}${heroBannerHtml()}`;
  h += `<div class="card hero span2" style="${(sc ? `background:linear-gradient(135deg,${esc(sc)},var(--accent2))` : '')}"><div class="lbl">${esc(isScoped() ? scopeName() + ' · net worth' : 'Family net worth')}${(clsApplies() ? ` · ${esc(viewClsLabel(clsFilter))} only` : '')}${(personFilter ? ` · ${personFolders(personFilter).length} folders` : '')}</div>`;
  if (!personFilter) h += `<div class="big">${C.fmtINR(t.value, 0)}</div>`;
  // 6.01: gauge for today's move (shown only by the Ice Dial, Sand Ring, Mint Arc, Lavender Pill and Graphite Knob themes); --g is 0..100, 50 = flat, +-3% = the ends
  if (!personFilter) h += `<span class="hero-gauge" aria-hidden="true" style="--g:${Math.max(4, Math.min(100, Math.round(50 + (t.dayChangePct || 0) * 50 / 3)))}">${C.fmtPct(t.dayChangePct)}</span>`;
  if (personFilter) h += personMetricsBlockHtml(t);
  else {
    h += `<div class="grid3"><div><small>Invested</small><b>${C.fmtShort(t.invested)}</b></div>`;
    h += `<div><small>Total P&amp;L</small><b>${sgn(t.pnl, C.fmtShort)}</b><small>${C.fmtPct(t.pnlPct)}</small></div>`;
    h += `<div><small>${dayWord()}</small><b>${sgn(t.dayChange, C.fmtShort)}</b><small>${C.fmtPct(t.dayChangePct)}</small>${(t.dayFlagged ? `<small class="day-flag" title="${esc(`Left out of the day change: ${t.dayFlags.slice(0, 8).join(', ')} (move over ±${C.DAY_PCT_MAX}% for a stock or ±${C.MF_DAY_PCT_MAX}% for a fund: price data looks wrong)`)}">⚠ ${t.dayFlagged} left out</small>` : '')}</div></div>`;
  }
  ((() => {
    const sp = classSplit(t);
    const parts = [['stock', 'Stocks'], ['mf', 'MF'], ['fd', 'FD'], ['sgb', 'SGB'], ['bond', 'Bonds'], ['other', 'Other']].filter(k => { return Math.abs(sp[k[0]]) >= 1; });
    if (parts.length > 1) h += `<div class="nw-split">${parts.map(k => { return `<div><small>${k[1]}</small><b>${C.fmtShort(sp[k[0]])}</b></div>`; }).join('')}</div>`;
  }))();
  if (S.holdings.length) h += `<div class="ret-lbl">Returns · ${esc(isScoped() ? scopeName() : 'whole family')}</div>${heroReturnsHtml(t.rows)}`;
  h += `<div class="hero-status">${priceStatusHtml(t)}</div></div>`;
  h += reminderCardHtml();
  h += priceAlertsCardHtml();
  h += eveningSummaryCardHtml();
  h += mfPickHtml();

  if (!S.holdings.length) {
    h = `<div class="dgrid">${heroBannerHtml()}`;
    h += `<section class="card span2 empty-library-intro"><span class="empty-library-mark" aria-hidden="true">👋</span><div><p class="eyebrow">YOUR PORTFOLIO STARTS HERE</p><h2>Welcome to ${esc(APP_NAME)}</h2><p>Choose a first step below. Add your family and account details, then enter holdings manually or import a statement. Every option is a direct link into the app.</p></div></section>`;
    h += `<div class="empty-journeys span2" aria-label="Getting started journeys">${EMPTY_JOURNEYS.map(j => {
  return `<button type="button" class="empty-journey" data-empty-journey="${j[0]}"><span class="ej-icon" aria-hidden="true">${j[1]}</span><span class="ej-copy"><b>${esc(j[2])}</b><small>${esc(j[3])}</small></span><span class="ej-arrow" aria-hidden="true">›</span></button>`;
}).join('')}</div></div>`;
    el.innerHTML = h; bindCommon(el); return;
  }
  // KPI tiles
  const stocks = t.rows.filter(r => { return r.type === 'stock' && r.m.priceSource !== 'cost'; });
  const agg = A.aggregateStocks(t.rows, CACHE.quotes, CACHE.stats).sort((a, b) => { return b.value - a.value; });
  const pricedAgg = agg.filter(a => { return a.priceSource !== 'cost'; });
  const up = pricedAgg.filter(a => { return a.dayPct > 0; }).length;
  const dn = pricedAgg.filter(a => { return a.dayPct < 0; }).length;
  const inProfit = t.rows.filter(r => { return r.pnl > 0; }).length;
  const kbar = p => { return `<i class="kbar" aria-hidden="true"><u style="width:${Math.max(0, Math.min(100, Math.round(p || 0)))}%"></u></i>`; }; // 6.10: thin progress bar in the KPI cards of the 6.10 themes (hidden in the other looks)
  h += '<div class="kpis span2">';
  h += `<div class="kpi k1 tap" data-kpi="holdings" role="button" tabindex="0"><small>Holdings</small><b>${t.rows.length}</b><span>${(memberFilter ? 'in this folder' : (personFilter ? personFolders(personFilter).length + ' folders' : S.members.length + ' folders'))}</span>${kbar(t.rows.length ? pricedAgg.length / t.rows.length * 100 : 0)}</div>`;
  h += `<div class="kpi k2 tap" data-kpi="profit" role="button" tabindex="0"><small>In profit</small><b>${inProfit} / ${t.rows.length}</b><span>${(t.rows.length ? Math.round(inProfit / t.rows.length * 100) : 0)}% of holdings</span>${kbar(t.rows.length ? inProfit / t.rows.length * 100 : 0)}</div>`;
  h += `<div class="kpi k3 tap" data-kpi="breadth" role="button" tabindex="0"><small>Advances / declines</small><b><span class="up">${up}</span> / <span class="dn">${dn}</span></b><span>stocks · ${dayWord(true)}</span>${kbar(up + dn ? up / (up + dn) * 100 : 0)}</div>`;
  const dv = divIncome();
  h += `<div class="kpi k4 tap" data-kpi="dividends" role="button" tabindex="0"><small>Dividends (12 m)</small><b>${(dv ? C.fmtShort(isScoped() ? scopeIds().reduce((a, id) => { return a + (dv.byMember[id] || 0); }, 0) : dv.total) : '—')}</b><span>${(dv ? 'estimated, NSE ex-dates' : 'open Reports to load')}</span></div>`;
  h += '</div>';
  h += mvnExtrasHtml(t); // 6.10: Nifty gauge + goal ring, shown only by the 6.10 themes

  if (isGridLayout() || menuLayout() === 'grid') h += quickTilesHtml();
  h += moversStripHtml();   // 6.30: movers, one row, above the indices
  h += indicesCard('span2');
  // allocation by portfolio / class (2.6: each card has its own Stocks / Mutual funds / FDs chips)
  const clsItems = Object.keys(t.byClass).map(k => { return { label: C.CLASS_LABEL[k] || k, value: t.byClass[k], color: CLASS_COLOR[k] || '#999' }; }).filter(x => { return isFinite(x.value) && x.value > 0; }).sort((a, b) => { return b.value - a.value; });
  let tMem = null;
  let memItems = [];
  if (!memberFilter) {
    tMem = cardSummary('mem', t);
    memItems = S.members.map((m, i) => { return { label: m.name, value: tMem.byMember[m.name] || 0, color: m.color || Charts.PALETTE[i % Charts.PALETTE.length], id: m.id }; }).filter(x => { return x.value > 0; }).sort((a, b) => { return b.value - a.value; });
    if (tMem.byMember.Unassigned) memItems.push({ label: 'Unassigned', value: tMem.byMember.Unassigned, color: '#999' });
    h += `<div class="card alloc-card"><h3>Allocation by ${(personFilter ? 'folder' : 'folder (account)')}${clsTitle('mem')}</h3>${clsChipsHtml('mem')}${(memItems.length ? `<div class="donut-wrap"><canvas id="dMem"></canvas>${legend(memItems)}</div>` : `<div class="muted small">No ${esc(viewClsLabel(cardCls('mem')).toLowerCase())} in this view.</div>`)}</div>`;
  }
  if (clsItems.length > 1 || memberFilter || clsItems.some(c => { return c.label === C.CLASS_LABEL.fd; })) h += `<div class="card alloc-card"><h3>Asset allocation${(clsApplies() ? ` · ${esc(viewClsLabel(clsFilter))}` : '')}</h3><div class="donut-wrap"><canvas id="dClass"></canvas>${legend(clsItems)}</div></div>`;
  const tAl = cardSummary('alloc', t);
  const aggAl = tAl === t ? agg : A.aggregateStocks(tAl.rows, CACHE.quotes, CACHE.stats).sort((a, b) => { return b.value - a.value; });
  const allocItems = dashAllocItems(tAl, aggAl);
  const unclassN = (dashAlloc === 'sector' || dashAlloc === 'industry') ? aggAl.filter(a => { return !sectorOf(a.ys, a.symbol); }).length : 0;
  h += `<div class="card alloc-card"><h3>Allocation · ${esc((DASH_ALLOC.filter(d => { return d[0] === dashAlloc; })[0] || DASH_ALLOC[0])[1])}${clsTitle('alloc')}</h3>${clsChipsHtml('alloc')}<div class="chips an-tabs" id="dAllocTabs">${DASH_ALLOC.map(d => { return `<button type="button" class="chip${(dashAlloc === d[0] ? ' on' : '')}" data-dal="${d[0]}">${d[1]}</button>`; }).join('')}</div>${(allocItems.length ? `<div class="donut-wrap"><canvas id="dAlloc"></canvas>${legend(allocItems.slice(0, 12))}</div>` : `<div class="muted small">${(dashAlloc === 'sector' || dashAlloc === 'industry' ? (secJob ? 'Loading sector data…' : 'Nothing in this view.') : 'Nothing to show.')}</div>`)}<div class="row gap wrap mt"><button type="button" class="btn ghost sm" data-act="analysis">Full analysis ›</button>${((dashAlloc === 'sector' || dashAlloc === 'industry') && aggAl.length ? `<button type="button" class="btn ghost sm" data-act="setsector">✎ Set a stock\'s sector${(unclassN ? ` (${unclassN} unclassified)` : '')}</button>` : '')}</div></div>`;
  const tTop = cardSummary('top', t);
  const topCls = cardCls('top');
  const topStocks = topHoldingItems(tTop, tTop === t ? agg : null).slice(0, 10).map((a, i) => { a.color = Charts.PALETTE[i % Charts.PALETTE.length]; a.sub = (a.value / (tTop.value || 1) * 100).toFixed(1) + '%'; return a; });
  h += `<div class="card alloc-card"><h3>Top holdings by value${clsTitle('top')}</h3>${clsChipsHtml('top')}${(topStocks.length ? barsHtml(topStocks) : `<div class="muted small">No ${esc(viewClsLabel(topCls).toLowerCase())} in this view.</div>`)}</div>`;
  // heatmap
  h += heatCardHtml('tmap');
  if (!isScoped()) { h += familyHeatHtml(); h += personReturnsCardHtml(); }
  // portfolios
  if (!isScoped()) h += personsCardHtml(t);
  if (!memberFilter) {
    h += `<div class="card"><h3>${(personFilter ? esc(scopeName()) + ' · folders' : 'Folders / accounts')}</h3>`;
    let fh = '';
    let fn = 0;
    S.members.filter(m => { return inScope(m.id); }).map(m => { return { m: m, t: summarizeForRender({ memberId: m.id }) }; }).sort((a, b) => { return b.t.value - a.t.value; }).forEach(x => {
      const m = x.m;
      const mt = x.t;
      fn++;
      fh += `<div class="list-item${tintCls(mt.pnlPct)}" data-report="${esc(m.id)}"${retTint(mt.pnlPct)}><div class="avatar" style="background:${esc(m.color || '#999')}">${esc(initials(m.name))}</div>`;
      fh += `<div class="grow"><div class="li-title">${esc(m.name)}</div><div class="li-sub">${(personFilter ? '' : esc((person(m.personId) || {}).name || '') + ' · ')}${mt.rows.length} holdings · <span class="${cls(mt.dayChange)}">${sgn(mt.dayChange, C.fmtShort)} ${dayWord(true)}</span>${(mt.unpriced ? ` · <span class="warn-t">${mt.unpriced} at cost</span>` : '')}</div>`;
      fh += `<div class="mini-bar"><i style="width:${(mt.value / (t.value || 1) * 100).toFixed(1)}%;background:${esc(m.color || '#999')}"></i></div></div>`;
      fh += `<div class="li-right"><b>${C.fmtShort(mt.value)}</b><span class="${cls(mt.pnl)}">${sgn(mt.pnl, C.fmtShort)} (${C.fmtPct(mt.pnlPct)})</span></div></div>`;
    });
    h += cboxHtml('home-folders', fh, fn) + '</div>'; // 4.01: compact box
  }
  // movers
  if (stocks.length) {
    const movers = agg.filter(a => { return a.hasPrice && a.priceSource !== 'cost' && isFinite(a.dayPct); }).sort((a, b) => { return b.dayPct - a.dayPct; });
    h += `<div class="card"><h3>${dayWord()}\'s movers</h3><div class="movers">`;
    movers.slice(0, 5).concat(movers.slice(-5).reverse()).forEach((a, i) => {
      if (i === 5) h += '<div class="mv-sep"></div>';
      h += `<div class="mv" data-sym="${esc(a.ys)}" style="${heatBg(a.dayPct, 6)}"><b>${esc(a.label || a.symbol)}</b><span>${C.fmtINR(a.price)}</span><span class="${cls(a.dayPct)}">${C.fmtPct(a.dayPct)}</span></div>`;
    });
    h += '</div><button class="btn ghost sm" data-act="reports">All reports ›</button></div>';
  }
  // insights
  const ins = A.insights(S, ctxFull(), Object.assign(scopeOpts(), { events: evList(), dividends: dv })).slice(0, 6);
  if (ins.length) {
    h += `<div class="card"><h3>Insights <span class="badge">not investment advice</span></h3>${ins.map(insightHtml).join('')}</div>`;
  }
  // events
  const up2 = upcomingEvents(t.rows, 21);
  h += `<div class="card"><h3>Upcoming events</h3>${(CACHE.events ? (up2.length ? up2.slice(0, 8).map(eventHtml).join('') : '<div class="muted small">No results, dividends or corporate actions for your stocks in the next 3 weeks.</div>') : '<div class="muted small">Loading NSE corporate calendar…</div>')}</div>`;
  h += '<div id="plusSlot" class="plus-slot span2" hidden></div><div id="v5Slot" class="plus-slot span2" hidden></div>';
  // FDs
  const fds = t.rows.filter(r => { return r.type === 'fd' && r.m.fd && !r.m.fd.matured; }).sort((a, b) => { return a.m.fd.daysLeft - b.m.fd.daysLeft; }).slice(0, 4);
  const maturedFds = t.rows.filter(r => { return r.type === 'fd' && r.m.fd && r.m.fd.matured; });
  if (fds.length || maturedFds.length) {
    h += '<div class="card"><h3>Fixed deposits</h3>';
    maturedFds.forEach(r => { h += `<div class="list-item fd-dask" data-id="${r.id}"><div class="grow"><div class="li-title">${esc(r.name)} <span class="badge warn fd-unred">MATURED</span> <small class="muted">not redeemed</small></div><div class="li-sub">${esc(r.member)} · ${C.fmtDate(r.m.fd.maturityDate)}${(r.h.maturityInstr === 'renew' ? ' · set to auto-renew' : '')}</div><div class="row wrap gap mt"><span class="small"><b>Renewed or redeemed?</b></span><button type="button" class="btn sm" data-fdact="autorenewed" data-fid="${esc(r.id)}">↻ Renewed</button><button type="button" class="btn sm ghost" data-fdact="withdrawn" data-fid="${esc(r.id)}">Mark redeemed</button></div></div><div class="li-right"><b>${C.fmtINR(r.value, 0)}</b><span class="muted">in net worth</span></div></div>`; });
    fds.forEach(r => { h += `<div class="list-item" data-id="${r.id}"><div class="grow"><div class="li-title">${esc(r.name)}</div><div class="li-sub">${esc(r.member)} · matures in ${r.m.fd.daysLeft} days</div></div><div class="li-right"><b>${C.fmtINR(r.m.fd.maturity, 0)}</b><span class="muted">${C.fmtDate(r.m.fd.maturityDate)}</span></div></div>`; });
    h += '</div>';
  }
  h += '</div>';
  el.innerHTML = h;
  // 6.34: the movers strip is wired here, on every render that draws it, not inside the indices refresh - that is
  // why its 5 / 10 min chips did nothing on a cold open
  if (typeof mvWire === 'function') mvWire();
  if ($('#plusSlot')) homePlus(t.rows);
  if ($('#v5Slot')) homeV5(t.rows);
  if ($('#dClass')) Charts.donut($('#dClass'), clsItems, { size: 120 });
  if ($('#dAlloc')) Charts.donut($('#dAlloc'), allocItems.slice(0, 12), { size: 120 });
  $$('[data-ccls]', el).forEach(b => { b.onclick = () => { const k = b.parentNode.getAttribute('data-ccard'); S.settings.cardCls = S.settings.cardCls || {}; S.settings.cardCls[k] = b.getAttribute('data-ccls'); save(); render(true); }; });
  $$('[data-act="setsector"]', el).forEach(b => { b.onclick = () => { setSectorFlow(aggAl); }; });
  $$('[data-dal]', el).forEach(b => { b.onclick = () => { dashAlloc = b.getAttribute('data-dal'); S.settings.dashAlloc = dashAlloc; save(); render(true); }; });
  $$('[data-act="analysis"]', el).forEach(b => { b.onclick = () => { anSec = { sector: 'sector', industry: 'industry', person: 'mix', broker: 'mix', fdbank: 'fd' }[dashAlloc] || 'sector'; setTab('analysis'); }; });
  if ($('#dMem')) Charts.donut($('#dMem'), memItems, { size: 130 });
  bindHeatCard(el, 'tmap', t.rows);
  drawFamilyHeat(el);
  bindCommon(el);
  $$('[data-report]', el).forEach(n => { n.onclick = () => { openPortfolioReport(n.getAttribute('data-report')); }; });
  $$('[data-person]', el).forEach(n => { n.onclick = () => { openPerson(n.getAttribute('data-person')); }; });
  $$('[data-sym]', el).forEach(n => { if (!n.classList.contains('tm-cell')) n.onclick = () => { openStockBySym(n.getAttribute('data-sym')); }; });
  $$('[data-topid]', el).forEach(n => { n.onclick = () => { openHolding(n.getAttribute('data-topid')); }; });
  $$('[data-act="unpriced"]', el).forEach(n => { n.onclick = showUnpriced; });
  $$('[data-act="reports"]', el).forEach(n => { n.onclick = () => { setTab('reports'); }; });
  $$('[data-qt]', el).forEach(n => { n.onclick = () => { setTab(n.getAttribute('data-qt')); }; });
  $$('[data-kpi]', el).forEach(n => {
    const go = () => {
      const k = n.getAttribute('data-kpi');
      if (k === 'holdings') { mainHoldFilter.pnl = ''; setTab('holdings'); }
      else if (k === 'profit') { mainHoldFilter.pnl = 'gain'; setTab('holdings'); }
      else if (k === 'breadth') openBreadth();
      else openDividends();
    };
    n.onclick = go; n.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  });
  ensureEvents();loadIndices();
  clearTimeout(renderDashboard._rt);renderDashboard._rt = setTimeout(() => { if (Date.now() - (renderDashboard._st || 0) > 10 * 60000) { renderDashboard._st = Date.now(); ensureStats(); } ensureMfRefs(); }, 1200);
}

// ---------------- report data loaders (cached in localStorage via CACHE) ----------------
function ctxFull() { return { quotes: CACHE.quotes, navs: CACHE.navs, stats: CACHE.stats || {} }; }
function nseSymSet() { const s = {}; S.holdings.forEach(h => { if (h.type === 'stock' && h.symbol && (h.exchange || 'NSE') === 'NSE') s[String(h.symbol).toUpperCase()] = 1; }); return s; }
function evList() { return (CACHE.events && CACHE.events.list) || []; }
var divMemo = { key: '', v: null };
function divIncome() {
  if (!CACHE.events) return null;
  const key = CACHE.events.t + '|' + S.holdings.length;
  if (divMemo.key !== key) divMemo = { key: key, v: A.dividendIncome(S.holdings, evList(), {}) };
  return divMemo.v;
}
function rowSyms(rows) { const s = {}; rows.forEach(r => { if (r.type === 'stock') s[String(r.h.symbol).toUpperCase()] = 1; }); return s; }
function upcomingEvents(rows, days) {
  const syms = rowSyms(rows);
  const now = Date.now() - 86400000;
  return evList().filter(e => { return syms[e.sym] && e.date >= now && e.date <= now + (days + 1) * 86400000; });
}
var EV_ICON = { results: '📊', board: '🏛️', dividend: '💰', bonus: '🎁', split: '✂️', rights: '📜', buyback: '🔄', demerger: '🧬', other: '📌' };
function eventHtml(e) {
  const d = `<div class="ev-d"><b>${new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', timeZone: 'UTC' })}</b><span>${new Date(e.date).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })}</span></div>`;
  const main = `<div class="li-title">${(EV_ICON[e.type] || '📌')} ${esc(e.sym)} <span class="badge ev-${esc(e.type)}">${esc(e.type === 'results' ? 'RESULTS' : e.type.toUpperCase())}</span></div><div class="li-sub">${esc(e.text)}${(e.type !== 'results' && e.type !== 'board' ? ' · ex-date' : '')}</div>`;
  const rows = eventExtra(e);
  if (!rows) return `<div class="ev">${d}<div class="grow">${main}</div></div>`;   // nothing more than its own line: flat, no tap
  const key = 'ev:' + e.sym + '|' + e.date + '|' + e.type + '|' + String(e.text || '').slice(0, 24);
  const open = INS_OPEN[key] === 'open';
  return `<div class="ev${(open ? ' ins-open' : '')}">${d}<div class="grow">${main}<button class="ev-btn" type="button" data-ins="${esc(key)}" aria-expanded="${(open ? 'true' : 'false')}">${(open ? bi('Hide details', '\u091b\u093f\u092a\u093e\u090f\u0902') : bi('Details', '\u092c\u094d\u092f\u094c\u0930\u093e'))} <span class="ins-chev" aria-hidden="true">▾</span></button><div class="ev-list">${rows.map(r => { return `<div class="ins-row${(r.wide ? ' wrap' : '')}"><span class="ins-n">${esc(r.label)}</span><b class="ins-v">${esc(r.num)}</b></div>`; }).join('')}</div></div></div>`;
}
// 6.26: an Insights row opens in place, so the number it shows can be checked against the stocks behind it.
// The summary line he scans stays as it is while the row is closed. The open state is kept per row for the session,
// because the screen re-renders on every price refresh and a row that closed itself would be worse than no row.
var INS_OPEN = {};
var INS_CAP = 8;
// 6.27: an Upcoming events row opens in place, the same way an Insights row does - same state map, same handler.
// Only a row with something real to add opens: the company name, a record date, a dividend amount, or a detail the
// feed carries beyond the one line. A row that would only repeat itself stays flat, with no chevron and no tap.
var EV_TYPES = { results: ['Results', '\u0928\u0924\u0940\u091c\u0947'], board: ['Board meeting', '\u092c\u094b\u0930\u094d\u0921 \u092c\u0948\u0920\u0915'], dividend: ['Dividend', '\u0932\u093e\u092d\u093e\u0902\u0936'], bonus: ['Bonus', '\u092c\u094b\u0928\u0938'], split: ['Stock split', '\u0938\u094d\u091f\u0949\u0915 \u0938\u094d\u092a\u094d\u0932\u093f\u091f'], rights: ['Rights', '\u0930\u093e\u0907\u091f\u094d\u0938'], buyback: ['Buyback', '\u092c\u093e\u092f\u092c\u0948\u0915'], demerger: ['Demerger', '\u0921\u0940\u092e\u0930\u094d\u091c\u0930'], other: ['Corporate action', '\u0915\u0949\u0930\u094d\u092a\u094b\u0930\u0947\u091f \u090f\u0915\u094d\u0936\u0928'] };
function evTypeName(t) { const p = EV_TYPES[t] || EV_TYPES.other; return bi(p[0], p[1]); }
function eventCompany(sym) {
  const s = String(sym || '').toUpperCase();
  let out = '';
  (S.holdings || []).forEach(h => { if (!out && h.type === 'stock' && String(h.symbol || '').toUpperCase() === s) out = h.name || ''; });
  return out;
}
function eventDay(ms) { return ms ? new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : ''; }
function eventExtra(e) {
  const co = eventCompany(e.sym);
  const detail = String(e.text || '').trim();
  const hasMore = !!(co && co.toUpperCase().indexOf(String(e.sym || '').toUpperCase()) < 0) || !!e.recDate || (isFinite(e.amount) && e.amount > 0) || /\u2014|—/.test(detail);
  if (!hasMore) return null;
  const rows = [];
  if (co) rows.push({ label: bi('Company', '\u0915\u0902\u092a\u0928\u0940'), num: co });
  rows.push({ label: bi('Event', '\u0918\u091f\u0928\u093e'), num: evTypeName(e.type) });
  rows.push({ label: bi('Date', '\u0924\u093e\u0930\u0940\u0916'), num: eventDay(e.date) });
  if (e.recDate) rows.push({ label: bi('Record date', '\u0930\u093f\u0915\u0949\u0930\u094d\u0921 \u0924\u093e\u0930\u0940\u0916'), num: eventDay(e.recDate) });
  if (isFinite(e.amount) && e.amount > 0) rows.push({ label: bi('Dividend', '\u0932\u093e\u092d\u093e\u0902\u0936'), num: '\u20b9' + e.amount + ' ' + bi('per share', '\u092a\u094d\u0930\u0924\u093f \u0936\u0947\u092f\u0930') });
  if (detail) rows.push({ label: bi('Detail', '\u0935\u093f\u0935\u0930\u0923'), num: detail, wide: 1 });
  rows.push({ label: bi('Source', '\u0938\u094d\u0930\u094b\u0924'), num: (e.src === 'nse-ca' ? bi('NSE corporate actions', 'NSE \u0915\u0949\u0930\u094d\u092a\u094b\u0930\u0947\u091f \u090f\u0915\u094d\u0936\u0928') : bi('NSE board meetings and results', 'NSE \u092c\u094b\u0930\u094d\u0921 \u092c\u0948\u0920\u0915 \u0914\u0930 \u0928\u0924\u0940\u091c\u0947')) });
  return rows;
}
function insightHtml(i) {
  const rows = (i.rows || []);
  if (!i.key || !rows.length) return `<div class="ins ins-${esc(i.level)}"><span class="ins-i">${i.icon}</span><div class="grow"><b>${esc(i.title)}</b><div class="li-sub">${esc(i.detail || '')}</div></div></div>`;
  const st = INS_OPEN[i.key] || '';
  const open = st === 'open' || st === 'all';
  const all = st === 'all';
  const body = rows.map((r, k) => { return `<div class="ins-row${(k >= INS_CAP && !all ? ' ins-more' : '')}"><span class="ins-n">${esc(r.label)}</span><b class="ins-v">${esc(r.num)}</b></div>`; }).join('');
  const more = rows.length > INS_CAP ? `<button class="ins-all" type="button" data-ins-all="${esc(i.key)}">${(all ? 'Show first ' + INS_CAP : 'See all ' + rows.length)}</button>` : '';
  return `<div class="ins ins-${esc(i.level)}${(open ? ' ins-open' : '')}${(all ? ' ins-expanded' : '')}"><span class="ins-i">${i.icon}</span><div class="grow"><button class="ins-head" type="button" data-ins="${esc(i.key)}" aria-expanded="${(open ? 'true' : 'false')}"><b>${esc(i.title)}</b><span class="ins-chev" aria-hidden="true">▾</span></button><div class="li-sub">${esc(i.detail || '')}</div><div class="ins-list"${(rows.length > INS_CAP ? ' data-cap="' + INS_CAP + '"' : '')}>${body}</div>${more}</div></div>`;
}
// one delegated listener for every Insights row on every screen; the cards themselves are re-rendered constantly
function insWire() {
  if (insWire.done || typeof document === 'undefined') return;
  insWire.done = true;
  document.addEventListener('click', ev => {
    const t = ev.target;
    if (!t || !t.closest) return;
    const head = t.closest('[data-ins]');
    if (head) {
      const el = head.closest('.ins') || head.closest('.ev'); if (!el) return;
      const key = head.getAttribute('data-ins');
      const open = el.classList.toggle('ins-open');
      if (!open) el.classList.remove('ins-expanded');
      INS_OPEN[key] = open ? (el.classList.contains('ins-expanded') ? 'all' : 'open') : '';
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
      // an events row carries its own label, so the label has to follow the tap as well as the chevron
      if (head.classList.contains('ev-btn')) head.innerHTML = esc(open ? bi('Hide details', '\u091b\u093f\u092a\u093e\u090f\u0902') : bi('Details', '\u092c\u094d\u092f\u094c\u0930\u093e')) + ' <span class="ins-chev" aria-hidden="true">\u25be</span>';
      ev.preventDefault(); return;
    }
    const btn = t.closest('[data-ins-all]');
    if (btn) {
      const el = btn.closest('.ins'); if (!el) return;
      const key = btn.getAttribute('data-ins-all');
      const ex = el.classList.toggle('ins-expanded');
      INS_OPEN[key] = ex ? 'all' : 'open';
      const n = el.querySelectorAll('.ins-row').length;
      btn.textContent = ex ? ('Show first ' + INS_CAP) : ('See all ' + n);
      ev.preventDefault();
    }
  }, true);
}
insWire();

var evJob = null;
function ensureEvents(force) {
  if (evJob) return evJob;
  if (!force && CACHE.events && CACHE.events.day === istDayKey() && CACHE.events.ok) return Promise.resolve();
  if (!force && CACHE.events && CACHE.events.t && Date.now() - CACHE.events.t < 5 * 60000) return Promise.resolve(); // 2.19.1: a failed load no longer retries in a render loop
  const set = nseSymSet();if (!Object.keys(set).length) return Promise.resolve();
  const now = Date.now();
  const D = 86400000;
  const P = A.nseDateParam;
  const evUrl = `https://www.nseindia.com/api/event-calendar?index=equities&from_date=${P(now - 60 * D)}&to_date=${P(now + 90 * D)}`;
  const caUrl = `https://www.nseindia.com/api/corporates-corporateActions?index=equities&from_date=${P(now - 365 * D)}&to_date=${P(now + 90 * D)}`;
  const res = { ev: null, ca: null };
  evJob = Promise.all([
    httpGet(evUrl).then(t => { res.ev = A.parseNseEvents(t, set); }).catch(e => { res.evErr = e.message; }),
    httpGet(caUrl).then(t => { res.ca = A.parseNseActions(t, set); }).catch(e => { res.caErr = e.message; })
  ]).then(() => {
    const old = CACHE.events || {};
    const list = (res.ev || (old.list || []).filter(e => { return e.src === 'nse-ev'; })).concat(res.ca || (old.list || []).filter(e => { return e.src === 'nse-ca'; }));
    CACHE.events = { day: istDayKey(), t: Date.now(), list: A.dedupeEvents(list), ok: !!(res.ev && res.ca), err: [res.evErr, res.caErr].filter(Boolean).join('; ') };
    saveCache(); evJob = null;
    if (tab === 'dashboard' || tab === 'reports') render(true);
  });
  return evJob;
}

var statsJob = null, statsProgress = null, statsTried = {};
function ensureStats(force) {
  if (statsJob) return statsJob;
  CACHE.stats = CACHE.stats || {};
  const today = istDayKey();
  const qk = A.periodRefs().qeKey;
  const tnow = Date.now(); statsTried = statsTried || {};
  const syms = stockSymbols().filter(s => { const st = CACHE.stats[s]; return force || ((!st || istDayKey(st.ts) !== today || st.qeKey !== qk || !('firstTrade' in st)) && !(tnow - (statsTried[s] || 0) < 5 * 60000)); });
  if (!syms.length) return Promise.resolve();
  syms.forEach(s => { statsTried[s] = tnow; }); // 2.19.1: failed symbols wait 5 min instead of looping
  const batches = []; for (let i = 0; i < syms.length; i += 20) batches.push(syms.slice(i, i + 20));
  let done = 0; statsProgress = { done: 0, total: syms.length };
  function upd() { const p = $('#statsProg'); if (p) { p.querySelector('i').style.width = (statsProgress.done / statsProgress.total * 100).toFixed(0) + '%'; p.querySelector('span').textContent = statsProgress.done + ' / ' + statsProgress.total; } }
  function round(list) {
    const failed = [];
    return pool(list, 2, b => {
      return yahoo(`/v7/finance/spark?symbols=${b.map(encodeURIComponent).join(',')}&range=max&interval=1mo`).then(t => {
        const m = A.parseSparkStats(t);
        b.forEach(s => { const st = m[s]; if (st) { CACHE.stats[s] = { ts: Date.now(), ath: st.ath, atl: st.atl, athClose: st.athClose, atlClose: st.atlClose, athDate: st.athDate, atlDate: st.atlDate, high52: st.high52, low52: st.low52, yeClose: st.yeClose, qeClose: st.qeClose, yeKey: st.yeKey, qeKey: st.qeKey, firstTrade: st.firstTrade || 0, listClose: st.listClose, m1Close: st.m1Close }; } });
        done += b.length; statsProgress.done = Math.min(done, syms.length); upd();
      }, () => { failed.push(b); });
    }).then(() => { return failed; });
  }
  statsJob = round(batches).then(f => { return f.length ? round(f) : f; }).then(() => {
    saveCache(); statsJob = null; statsProgress = null;
    if (tab === 'reports' || tab === 'dashboard' || tab === 'stocks') render(true);
  });
  return statsJob;
}

// shareholding pattern (screener.in via relay), cached a week per symbol
var SH_TTL = 7 * 86400000;
function loadShareholding(sym, force) {
  CACHE.sh = CACHE.sh || {};
  const c = CACHE.sh[sym];
  if (!force && c && Date.now() - c.ts < SH_TTL) return Promise.resolve(c.d);
  return httpGet(`https://www.screener.in/company/${encodeURIComponent(sym)}/`).then(t => {
    const d = A.parseScreenerShareholding(t);
    CACHE.sh[sym] = { ts: Date.now(), d: d }; saveCache();
    return d;
  });
}
var shJob = null, shProgress = null;
function loadShareholdingTop(n) {
  if (shJob) return shJob;
  const t = C.summarize(S, ctx(), scopeOpts());
  const agg = A.aggregateStocks(t.rows, CACHE.quotes, CACHE.stats).filter(a => { return a.exchange === 'NSE' || !a.exchange; }).sort((a, b) => { return b.value - a.value; });
  const list = agg.filter(a => { const c = (CACHE.sh || {})[a.symbol]; return !c || Date.now() - c.ts >= SH_TTL; }).slice(0, n || 30);
  if (!list.length) return Promise.resolve();
  shProgress = { done: 0, total: list.length };
  shJob = pool(list, 1, a => { return loadShareholding(a.symbol).catch(() => { }).then(() => { shProgress.done++; const p = $('#shProg'); if (p) p.textContent = shProgress.done + ' / ' + shProgress.total; }); }).then(() => {
    shJob = null; shProgress = null; if (tab === 'reports') render(true);
  });
  return shJob;
}
function shareholdingCard(sym) {
  return `<div class="card"><h3>Shareholding pattern <span class="muted small">screener.in</span></h3><div id="shBox" data-shsym="${esc(sym)}" class="muted small">Loading…</div></div>`;
}
function fillShareholding(box, sym) {
  if (!box) return;
  loadShareholding(sym).then(d => {
    if (!document.body.contains(box)) return;
    if (!d) { box.textContent = `Shareholding pattern not available for ${sym}.`; return; }
    const n = d.quarters.length;
    const from = Math.max(0, n - 6);
    const ch = A.shareholdingChange(d);
    let x = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Holder</th>${d.quarters.slice(from).map(q => { return `<th class="num">${esc(q)}</th>`; }).join('')}<th class="num">QoQ</th></tr></thead><tbody>`;
    [['Promoters', d.promoters], ['FIIs', d.fiis], ['DIIs', d.diis], ['Public', d.public]].forEach(r => {
      const a = r[1] || [];
      const dl = a[n - 1] - a[n - 2];
      x += `<tr><td>${r[0]}</td>${a.slice(from).map(v => { return `<td class="num">${(isFinite(v) ? v.toFixed(2) + '%' : '—')}</td>`; }).join('')}<td class="num ${cls(dl)}">${(isFinite(dl) ? (dl > 0 ? '+' : '') + dl.toFixed(2) : '—')}</td></tr>`;
    });
    x += '</tbody></table></div>';
    if (ch && ch.flags.length) x += `<div class="flags">${ch.flags.map(f => { return `<span class="badge ${(f.bad ? 'neg' : 'pos')}">${esc(f.t)}</span>`; }).join(' ')}</div>`;
    x += '<p class="hint">Quarter-end holding % from screener.in. Promoter pledge data is not available from this source.</p>';
    box.classList.remove('muted', 'small');box.innerHTML = x;
  }).catch(e => { if (document.body.contains(box)) box.textContent = `Shareholding unavailable: ${e.message}`; });
}

// ---------------- market indices heatmap (one Yahoo spark batch) ----------------
var INDICES = [['^NSEI', 'NIFTY 50'], ['^BSESN', 'SENSEX'], ['^NSEBANK', 'NIFTY BANK'], ['^CNXIT', 'NIFTY IT'], ['^CNXAUTO', 'NIFTY AUTO'], ['^CNXPHARMA', 'NIFTY PHARMA'],
  ['^CNXFMCG', 'NIFTY FMCG'], ['^CNXMETAL', 'NIFTY METAL'], ['^CNXREALTY', 'NIFTY REALTY'], ['^CNXENERGY', 'NIFTY ENERGY'], ['^CNXFIN', 'NIFTY FIN SERVICE'], ['^CNXPSUBANK', 'NIFTY PSU BANK'],
  ['^CNXINFRA', 'NIFTY INFRA'], ['^CNXMEDIA', 'NIFTY MEDIA'], ['^CNX100', 'NIFTY 100'], ['^NSEMDCP50', 'NIFTY MIDCAP 50'], ['NIFTY_MIDCAP_100.NS', 'NIFTY MIDCAP 100'], ['^CNXSC', 'NIFTY SMALLCAP 100'], ['^INDIAVIX', 'INDIA VIX']];
var idxJob = null;
function loadIndices(force) {
  if (idxJob) return idxJob;
  const c = CACHE.indices;
  if (!force && c && Date.now() - c.ts < quoteTtl()) return Promise.resolve();
  if (typeof upxIndexSync === 'function') { try { upxIndexSync(force); } catch (e) { } }   // 6.28: Upstox first
  idxJob = sparkBatch(INDICES.map(i => { return i[0]; })).then(m => {
    // 6.28: an index Upstox answered for keeps the Upstox price and its age; Yahoo only fills the rest.
    const old = (CACHE.indices && CACHE.indices.q) || {};
    Object.keys(m || {}).forEach(sym => { const u = old[sym]; if (u && u.src === 'upstox' && Date.now() - (+u.ts || 0) < 2 * 60000) m[sym] = u; });
    CACHE.indices = { ts: Date.now(), q: m }; saveCache();
  }).catch(e => { if (CACHE.indices) CACHE.indices.err = e.message; }).then(() => {
    idxJob = null;
    $$('.idx-box').forEach(b => { b.innerHTML = indicesInner(); bindIndexTiles(b); });
    if (typeof mvWire === 'function') mvWire();   // 6.30: the movers strip's window toggle and its list
  });
  return idxJob;
}
// Index heatmap: same colour scale and tile look as the advances / declines heatmap (green / red, intensity = % change).
// Benchmarks first, then sector indices sorted by today's move. Tap a tile for its level and previous close.
var IDX_BENCH = { '^NSEI': 1, '^BSESN': 1, '^NSEBANK': 1, '^CNX100': 1, '^NSEMDCP50': 1, 'NIFTY_MIDCAP_100.NS': 1, '^CNXSC': 1, '^INDIAVIX': 1 };
var IDX_CAP = 2; // indices move less than single stocks: full colour at ±2%
function indexRows() {
  const c = CACHE.indices; if (!c || !c.q) return [];
  const ttl = (typeof quoteTtl === 'function') ? quoteTtl() : 60000;
  return INDICES.map(i => {
    const q = c.q[i[0]]; if (!q || !isFinite(q.price)) return null;
    const age = q.time ? Date.now() - (+q.time || 0) : NaN;
    return { sym: i[0], name: i[1], price: q.price, prevClose: q.prevClose, pct: q.prevClose ? (q.price - q.prevClose) / q.prevClose * 100 : NaN,
      bench: !!IDX_BENCH[i[0]], vix: i[0] === '^INDIAVIX', src: q.src || 'yahoo', time: q.time || 0,
      age: age, old: isFinite(age) ? age > ttl : false };
  }).filter(Boolean);
}
function idxSrcText(r) {
  const src = (r.src === 'upstox') ? ('Upstox ' + (r.sym === '^BSESN' ? 'BSE' : 'NSE')) : 'Yahoo, may be delayed';
  const when = r.time ? (typeof clockIST === 'function' ? clockIST(r.time) : '') : '';
  return src + (when ? ' · ' + when : '');
}
function indexTile(r, dark) {
  // VIX up = more fear, so it is coloured inversely
  const colPct = r.vix ? -r.pct : r.pct;
  const tip = r.name + ' ' + C.fmtPct(r.pct) + (r.vix ? ' (volatility: up = more fear)' : '') + ' · ' + idxSrcText(r) + (r.old ? ' · ' + bi('old', 'पुराना') : '');
  return `<button type="button" class="idx-tile${(r.bench ? ' bench' : '')}${(r.old ? ' idx-old' : '')}" data-idx="${esc(r.sym)}" style="background:${A.heatColor(colPct, IDX_CAP, dark)}" title="${esc(tip)}"><b>${esc(r.name)}</b><span class="lv">${C.fmtNum(r.price, 2)}</span><span class="p">${C.fmtPct(r.pct)}</span></button>`;
}
function indicesInner() {
  const c = CACHE.indices;
  if (!c || !c.q) return '<div class="muted small">Loading indices…</div>';
  const dark = isDark();
  const rows = indexRows();
  if (!rows.length) return `<div class="muted small">Indices unavailable right now${(c.err ? ` (${esc(c.err)})` : '')}.</div>`;
  const bench = rows.filter(r => { return r.bench; });
  const sect = rows.filter(r => { return !r.bench; }).sort((a, b) => { return (isFinite(b.pct) ? b.pct : -99) - (isFinite(a.pct) ? a.pct : -99); });
  const nonVix = rows.filter(r => { return !r.vix && isFinite(r.pct); });
  const up = nonVix.filter(r => { return r.pct > 0; }).length;
  const dn = nonVix.filter(r => { return r.pct < 0; }).length;
  let x = `<div class="idx-sum"><span class="up">▲ ${up} up</span><span class="dn">▼ ${dn} down</span>${(nonVix.length - up - dn ? '<span>' + (nonVix.length - up - dn) + ' flat</span>' : '')}</div>`;
  x += `<div class="idx-heat bench">${bench.map(r => { return indexTile(r, dark); }).join('')}</div>`;
  if (sect.length) x += `<div class="idx-sub">Sectors</div><div class="idx-heat">${sect.map(r => { return indexTile(r, dark); }).join('')}</div>`;
  x += `<div class="heat-legend"><span>-${IDX_CAP}%</span><i></i><span>+${IDX_CAP}%</span></div>`;
  // 6.28: the footer tells the truth about which source each number came from, and names the ones Upstox does not carry
  const upxRows = rows.filter(r => { return r.src === 'upstox'; });
  const yhRows = rows.filter(r => { return r.src !== 'upstox'; });
  const srcLine = (upxRows.length ? `Upstox ${(upxRows.some(r => { return r.sym === '^BSESN'; }) ? 'BSE / NSE' : 'NSE')}` : 'Yahoo Finance')
    + (yhRows.length ? ` · Yahoo for ${yhRows.map(r => { return r.name; }).join(', ')} (no Upstox key)` : '');
  x += `<div class="hint" style="margin-top:4px">${esc(srcLine)} · ${fmtTime(c.ts)}${(c.err ? ' · last refresh failed' : '')} · India VIX coloured inversely (up = more fear)</div>`;
  return x;
}
function bindIndexTiles(root) {
  $$('.idx-tile', root || document).forEach(b => {
    b.onclick = () => {
      const r = indexRows().filter(x => { return x.sym === b.getAttribute('data-idx'); })[0]; if (!r) return;
      toast(r.name + ' ' + C.fmtNum(r.price, 2) + ' · ' + C.fmtPct(r.pct) + (isFinite(r.prevClose) ? ` · prev close ${C.fmtNum(r.prevClose, 2)}` : ''));
    };
  });
}
function indicesCard(extraCls) { return `<div class="card idx-card ${(extraCls || '')}"><h3>Market indices · today <span class="muted small">heatmap</span></h3><div class="idx-box">${indicesInner()}</div></div>`; }

// ---------------- family: persons and their folders ----------------
function personTotals(pid) { const ids = personFolders(pid).map(m => { return m.id; }); return summarizeForRender({ memberIds: ids }); }
function personHeatPct(t) {
  if (heatMode !== 'day') return t.pnlPct;
  const prev = t.value - t.dayChange;
  return prev ? t.dayChange / prev * 100 : NaN;
}
function personStatsHtml(t) {
  return `<div class="li-right three-lines"><span class="metric-line"><small>Total amount</small><b>${C.fmtShort(t.value)}</b></span><span class="metric-line"><small>${dayWord()} profit</small><b class="${cls(t.dayChange)}">${sgn(t.dayChange, C.fmtShort)}</b></span><span class="metric-line"><small>Total profit</small><b class="${cls(t.pnl)}">${sgn(t.pnl, C.fmtShort)}</b></span></div>`;
}
function personMetricsBlockHtml(t) {
  return `<div class="person-metrics"><div><small>Total amount</small><b>${C.fmtShort(t.value)}</b></div><div><small>${dayWord()} profit</small><b class="${cls(t.dayChange)}">${sgn(t.dayChange, C.fmtShort)}</b><small>${C.fmtPct(t.dayChangePct)}</small></div><div><small>Total profit</small><b class="${cls(t.pnl)}">${sgn(t.pnl, C.fmtShort)}</b><small>${C.fmtPct(t.pnlPct)}</small></div></div>`;
}
function personsCardHtml(t) {
  const ps = (S.persons || []).filter(p => { return personFolders(p.id).length; });
  if (!ps.length) return '';
  let h = '<div class="card"><h3>By person <span class="muted small">tap for combined view</span></h3>';
  ps.map(p => { return { p: p, t: personTotals(p.id) }; }).sort((a, b) => { return b.t.value - a.t.value; }).forEach(x => {
    const p = x.p;
    const pt = x.t;
    const n = personFolders(p.id).length;
    const heatPct = personHeatPct(pt);
    h += `<div class="list-item${tintCls(heatPct)}" data-person="${esc(p.id)}"${retTint(heatPct)}><div class="avatar" style="background:${esc(p.color || '#999')}">${esc(initials(p.name))}</div>`;
    h += `<div class="grow"><div class="li-title">${esc(p.name)}${entityBadge(p)}</div><div class="li-sub">${n} folder${(n > 1 ? 's' : '')} · ${pt.rows.length} holdings</div>`;
    h += `<div class="mini-bar"><i style="width:${(pt.value / (t.value || 1) * 100).toFixed(1)}%;background:${esc(p.color || '#999')}"></i></div></div>`;
    h += personStatsHtml(pt) + '</div>';
  });
  return h + '</div>';
}
function entityBadge(p) { return p.entity && p.entity !== 'Individual' ? ` <span class="badge ent">${esc(p.entity)}</span>` : ''; }

// ---------------- Analysis: sector-wise and more ----------------
var anSec = 'sector', secJob = null;
// 2.6: your choice > bundled NSE/BSE map (js/sectors.js) > Yahoo (if it answered) > company-name keywords
function holdingBySym(ys) { for (let i = 0; i < S.holdings.length; i++) { const h = S.holdings[i]; if (h.type === 'stock' && h.symbol && C.yahooSymbol(h.symbol, h.exchange) === ys) return h; } return null; }
function sectorOf(ys, sym, h) {
  const key = C.cleanSymbol(sym || '').toUpperCase();
  const o = (S.sectorOverride || {})[key] || (S.sectorOverride || {})[String(sym).toUpperCase()];
  if (o) return typeof o === 'string' ? { sector: o, industry: o, manual: true } : { sector: o.sector, industry: o.industry || o.sector, manual: true };
  h = h || holdingBySym(ys);
  const q = CACHE.quotes[ys] || {};
  const names = h ? [C.stockLabel(h), h.name, C.knownName(h.isin), C.knownName(h.symbol), q.name] : [q.name];
  const st = window.Sectors ? Sectors.lookup(key, names.filter(Boolean)) : null;
  if (st && !st.guess) return st;
  const c = (CACHE.sectors || {})[ys]; if (c && c.sector) return c;
  return st || null;
}
function mfCatOf(h) {
  const o = (S.sectorOverride || {})[`MF:${(h.schemeCode || h.name)}`];
  if (o) return { sector: o.sector || o, industry: o.industry || o.sector || o, manual: true };
  return window.Sectors ? Sectors.mfCategory(h.name, h.category) : { sector: 'Mutual funds', industry: 'Mutual funds' };
}
function sectorLineHtml(h) {
  if (!h) return '';
  if (h.type === 'stock') {
    const s = sectorOf(C.yahooSymbol(h.symbol, h.exchange), h.symbol, h);
    return `<div class="sec-line">🏭 <b>${esc(s ? s.sector : 'Unclassified')}</b>${(s && s.industry && s.industry !== s.sector ? ` · ${esc(s.industry)}` : '')}${(s && s.manual ? ' <span class="badge">set by you</span>' : (s && s.guess ? ' <span class="badge">from name</span>' : ''))} <button type="button" class="btn sm ghost" data-setsec="${esc(h.symbol)}">✎ Sector</button></div>`;
  }
  if (h.type === 'mf') { const c = mfCatOf(h); return `<div class="sec-line">🧺 <b>${esc(c.sector)}</b> · ${esc(c.industry)}</div>`; }
  return '';
}
function ensureSectors() {
  if (secJob) return secJob;
  CACHE.sectors = CACHE.sectors || {};
  const need = stockSymbols().filter(ys => { const st = sectorOf(ys, ys.replace(/\.(NS|BO)$/, '')); if (st && !st.guess) return false; const c = CACHE.sectors[ys]; return !c || (!c.sector && Date.now() - (c.t || 0) > 7 * DAYMS); }).slice(0, 40);
  if (!need.length) return Promise.resolve();
  secJob = pool(need, 3, ys => {
    return yahoo(`/v1/finance/search?q=${encodeURIComponent(ys)}&quotesCount=3&newsCount=0`).then(t => {
      const j = JSON.parse(t);
      const q = (j.quotes || []).filter(x => { return x.symbol === ys; })[0] || (j.quotes || [])[0] || {};
      CACHE.sectors[ys] = { sector: q.sectorDisp || q.sector || '', industry: q.industryDisp || q.industry || '', t: Date.now() };
    }).catch(() => { CACHE.sectors[ys] = { sector: '', industry: '', t: Date.now() }; });
  }).then(() => { secJob = null; saveCache(); if (tab === 'analysis' || tab === 'dashboard') render(true); });
  return secJob;
}

// dashboard: extra allocation views next to Asset allocation
var DASH_ALLOC = [['sector', '🏭 Sector'], ['industry', '🔧 Industry'], ['person', '👪 Person'], ['broker', '🏦 Broker / account'], ['equity', '📈 Stocks vs funds vs FD'], ['mcap', '📏 Market cap'], ['fdbank', '🏛 FD by bank']];
var dashAlloc = 'sector';
// 2.6: per-card asset-class chips (unset = follow the menu's Asset type filter)
function cardCls(k) { const cc = S.settings.cardCls || {}; return cc[k] !== undefined && cc[k] !== null ? cc[k] : (clsApplies() ? clsFilter : ''); }
function cardSummary(k, tDefault) {
  const c = cardCls(k);
  const g = clsApplies() ? clsFilter : '';
  return c === g ? tDefault : summarizeForRender(scopeOpts(c));
}
function clsChipsHtml(k) { const cur = cardCls(k); return `<div class="chips cls-chips" data-ccard="${k}">${viewClsList().map(c => { return `<button type="button" class="chip sm${(cur === c[0] ? ' on' : '')}" data-ccls="${c[0]}">${(c[0] ? c[1] : '🧩 All')}</button>`; }).join('')}</div>`; }
function clsTitle(k) { const c = cardCls(k); return c ? ` · ${esc(viewClsLabel(c))}` : ''; }
function topHoldingItems(tt, aggPre) {
  const out = [];
  const agg = aggPre || A.aggregateStocks(tt.rows, CACHE.quotes, CACHE.stats);
  // 3.14: inv = invested (cost; FD principal) shown next to the current value
  agg.forEach(a => { out.push({ label: a.label || a.symbol, value: a.value, inv: a.invested, attr: ` data-sym="${esc(a.ys)}"` }); });
  const mf = {};
  tt.rows.forEach(r => {
    if (r.type === 'stock' || !(r.value > 0)) return;
    if (r.type === 'mf') { const k = `mf:${(r.h.schemeCode || r.name)}`; if (!mf[k]) { mf[k] = { label: `🧺 ${r.name}`, value: 0, inv: 0, attr: ` data-topid="${esc(r.id)}"` }; out.push(mf[k]); } mf[k].value += r.value; mf[k].inv += r.invested || 0; }
    else out.push({ label: (r.type === 'fd' ? `🏦 ${(r.h.bank || 'FD')}${(r.m.fd && r.m.fd.maturityDate ? ` · ${C.fmtDate(r.m.fd.maturityDate)}` : '')}` : (CLASS_ICON[r.cls] || '💼') + ' ' + r.name) + ' · ' + r.member, value: r.value, inv: r.invested, attr: ` data-topid="${esc(r.id)}"` });
  });
  return out.sort((a, b) => { return b.value - a.value; });
}
function dashAllocItems(t, agg) {
  const map = {};
  const add = (k, v) => { if (v > 0) map[k] = (map[k] || 0) + v; };
  if (dashAlloc === 'sector' || dashAlloc === 'industry') {
    ensureSectors();
    const ind = dashAlloc === 'industry';
    agg.forEach(a => { const s = sectorOf(a.ys, a.symbol); add(s ? (ind ? (s.industry || s.sector) : s.sector) : 'Unclassified', a.value); });
    // 2.6: funds by category (equity / debt / hybrid…), FDs and other assets get their own slices instead of "Unclassified"
    t.rows.forEach(r => {
      if (r.type === 'stock') return;
      if (r.type === 'mf') { const c = mfCatOf(r.h); add(ind ? `MF · ${c.industry}` : c.sector, r.value); }
      else if (r.type === 'fd') add(ind ? `FD · ${(r.h.bank || 'Bank')}` : 'Fixed deposits', r.value);
      else add(C.CLASS_LABEL[r.cls] || 'Other', r.value);
    });
  } else if (dashAlloc === 'person') {
    t.rows.forEach(r => {
      const m = member(r.memberId);
      const p = m && person(m.personId);
      add(p ? p.name : 'Unassigned', r.value);
    });
  } else if (dashAlloc === 'broker') {
    t.rows.forEach(r => { const m = member(r.memberId); add(m ? (m.broker || kindLabel(m.kind)) : 'Unassigned', r.value); });
  } else if (dashAlloc === 'equity') {
    t.rows.forEach(r => { add(r.type === 'stock' ? 'Stocks' : r.type === 'mf' ? 'Mutual funds' : r.type === 'fd' ? 'Fixed deposits' : r.cls === 'sgb' ? 'SGBs' : r.cls === 'bond' ? 'Bonds' : 'Other', r.value); });
  } else if (dashAlloc === 'mcap') {
    agg.forEach(a => { add(C.CAP_LABEL[capOfH({ symbol: a.symbol, isin: a.isin, name: a.name })], a.value); });
    const cm = {}; C.CAP_ORDER.forEach(k => { cm[C.CAP_LABEL[k]] = C.CAP_COLOR[k]; });
    return C.CAP_ORDER.map(k => { return C.CAP_LABEL[k]; }).filter(l => { return map[l] > 0; }).map(l => { return { label: l, value: map[l], color: cm[l] }; });
  } else if (dashAlloc === 'fdbank') {
    t.rows.forEach(r => { if (r.type === 'fd') add(r.h.bank || 'FD', r.value); });
  }
  return Object.keys(map).map(k => { return { label: k, value: map[k] }; }).sort((a, b) => { return b.value - a.value; })
    .map((it, i) => { it.color = it.label === 'Unclassified' ? '#999' : (it.label === 'Fixed deposits' ? CLASS_COLOR.fd : Charts.PALETTE[i % Charts.PALETTE.length]); return it; });
}


// =====================================================================
// v2.5.0: market-cap split, period returns, heatmaps, Stocks / MF / FD menus, hero banner, ID review
// =====================================================================

// ---------------- market cap (Large / Mid / Small / Micro, SEBI / AMFI ranks) ----------------
function capOfH(h) { return C.capOf(h, S.capOverride || {}); }
function capGroups(agg) {
  const g = {}; C.CAP_ORDER.forEach(k => { g[k] = { key: k, name: C.CAP_LABEL[k], value: 0, invested: 0, pnl: 0, day: 0, items: [] }; });
  agg.forEach(a => {
    const k = capOfH({ symbol: a.symbol, isin: a.isin, name: a.name });
    const x = g[k]; x.value += a.value; x.invested += a.invested; x.pnl += a.pnl; x.day += a.dayChange || 0; x.items.push(a);
  });
  return C.CAP_ORDER.map(k => { return g[k]; }).filter(x => { return x.items.length; });
}
function capItems(groups) { return groups.map(g => { return { label: g.name, value: Math.max(0, g.value), color: C.CAP_COLOR[g.key] }; }).filter(i => { return i.value > 0; }); }
function capBadge(h) { const k = capOfH(h); return `<span class="badge cap cap-${k}">${esc(k === 'none' ? 'Unclassified' : C.CAP_LABEL[k].replace(' cap', ''))}</span>`; }
// allocation card: donut + table with value / weight / P&L per bucket
function capCardHtml(agg, canvasId, extraCls) {
  const tot = agg.reduce((s, a) => { return s + Math.max(0, a.value); }, 0);
  const groups = capGroups(agg);
  if (!groups.length) return '';
  let h = `<div class="card ${(extraCls || '')}"><h3>Market cap split <span class="muted small">Large · Mid · Small · Micro</span></h3>`;
  h += `<div class="donut-wrap"><canvas id="${canvasId}"></canvas>${legend(capItems(groups))}</div>`;
  h += `<div class="tbl-wrap mt"><table class="tbl cap-tbl"><thead><tr><th>Bucket</th><th class="num">Stocks</th><th class="num">Value</th><th class="num">Weight</th><th class="num">P&amp;L</th></tr></thead><tbody>${groups.map(g => {
  return `<tr data-capk="${g.key}"><td><i class="dot" style="background:${C.CAP_COLOR[g.key]}"></i>${esc(g.name)}</td><td class="num">${g.items.length}</td><td class="num">${C.fmtShort(g.value)}</td><td class="num">${(g.value / (tot || 1) * 100).toFixed(1)}%</td><td class="num ${cls(g.pnl)}">${sgn(g.pnl, C.fmtShort)}<small>${C.fmtPct(g.invested ? g.pnl / g.invested * 100 : 0)}</small></td></tr>`;
}).join('')}</tbody></table></div>`;
  h += `<p class="hint">SEBI / AMFI ranks: top 100 by market cap = Large, 101–250 = Mid, 251–500 = Small, the rest = Micro. Built-in list (approx. AMFI H2 2025); ${(groups.some(g => { return g.key === 'none'; }) ? 'stocks not in it show as Unclassified. ' : '')}<a href="#" data-act="setcap">Set the bucket for a stock</a>.</p></div>`;
  return h;
}
function setCapFlow(agg, onDone) {
  picker('Which stock?', agg.map(a => { const k = capOfH({ symbol: a.symbol, isin: a.isin, name: a.name }); const o = (S.capOverride || {})[String(a.symbol).toUpperCase()]; return { label: a.label || a.symbol, sub: C.CAP_LABEL[k] + (o ? ' (set by you)' : ''), value: a.symbol }; }), sym => { setCapFor(sym, onDone); });
}
function setCapFor(sym, onDone) {
  const key = C.cleanSymbol(sym).toUpperCase();
  picker(`Market cap for ${key}`, ['large', 'mid', 'small', 'micro', 'etf'].map(k => { return { label: C.CAP_LABEL[k], value: k, on: (S.capOverride || {})[key] === k }; }).concat([{ label: '↺ Use the built-in list', value: '__clear' }]), v => {
    S.capOverride = S.capOverride || {};
    if (v === '__clear') delete S.capOverride[key]; else S.capOverride[key] = v;
    save(); toast(key + ': ' + (v === '__clear' ? 'built-in classification' : C.CAP_LABEL[v])); if (onDone) onDone(); else render(true);
  });
}
function bindCapCard(el, agg, canvasId) {
  const c = $(`#${canvasId}`, el); if (c) Charts.donut(c, capItems(capGroups(agg)), { size: 120 });
  $$('[data-act="setcap"]', el).forEach(a => { a.onclick = e => { e.preventDefault(); setCapFlow(agg); }; });
  $$('[data-capk]', el).forEach(r => { r.onclick = () => { stockFilter.cap = r.getAttribute('data-capk'); setTab('stocks'); }; });
}

// ---------------- returns: this year (YTD), this quarter (QTD), yearly (XIRR / CAGR) ----------------
// Start-of-period values: stocks = monthly close of the month before (Yahoo spark, cached in CACHE.stats),
// mutual funds = NAV on the last day before the period (mfapi.in history, cached in CACHE.mfRef), FDs = accrued value
// on that day (calculated). Holdings bought inside the period start at cost. PPF / EPF / other assets have no history
// and are left out (the coverage line says how much of net worth the figure covers).
var mfRefJob = null;
function ensureMfRefs() {
  if (mfRefJob) return mfRefJob;
  CACHE.mfRef = CACHE.mfRef || {};
  const ref = A.periodRefs();
  const today = istDayKey();
  const codes = {};S.holdings.forEach(h => { if (h.type === 'mf' && h.schemeCode) codes[h.schemeCode] = 1; });
  const need = Object.keys(codes).filter(c => { const r = CACHE.mfRef[c]; return !r || r.qeKey !== ref.qeKey || (r.fail && istDayKey(r.ts) !== today); });
  if (!need.length) return Promise.resolve();
  mfRefJob = pool(need, 2, code => {
    return httpGet(`https://api.mfapi.in/mf/${encodeURIComponent(code)}`).then(t => {
      const j = JSON.parse(t);
      const d = (j && j.data) || [];
      let ye = NaN;
      let qe = NaN;
      for (let i = 0; i < d.length; i++) { // newest first: first NAV dated before the period start
        const dt = C.parseDate(d[i].date); if (!dt) continue; const ms = +dt - 5.5 * 3600000;
        if (isNaN(qe) && ms < ref.qStart) qe = parseFloat(d[i].nav);
        if (isNaN(ye) && ms < ref.yStart) { ye = parseFloat(d[i].nav); break; }
      }
      CACHE.mfRef[code] = { ts: Date.now(), yeKey: ref.yeKey, qeKey: ref.qeKey, ye: ye, qe: qe };
    }).catch(() => { CACHE.mfRef[code] = { ts: Date.now(), fail: 1 }; });
  }).then(() => { mfRefJob = null; saveCache(); if (tab === 'dashboard' || tab === 'mfs') render(true); });
  return mfRefJob;
}
function periodReturn(rows, which) {
  const ref = A.periodRefs();
  const start = which === 'ytd' ? ref.yStart : ref.qStart;
  const key = which === 'ytd' ? ref.yeKey : ref.qeKey;
  let v0 = 0;
  let v1 = 0;
  let covered = 0;
  let total = 0;
  rows.forEach(r => {
    if (r.type === 'stock' && r.h.position === 'short') return;
    total += Math.max(0, r.value);
    const bd = C.parseDate(r.h.buyDate || r.h.startDate);
    const boughtIn = bd && +bd >= start;
    let s0 = NaN;
    if (r.type === 'stock') {
      if (boughtIn) s0 = r.invested;
      else { const st = (CACHE.stats || {})[C.yahooSymbol(r.h.symbol, r.h.exchange)]; const px = st && (which === 'ytd' ? (st.yeKey === key ? st.yeClose : NaN) : (st.qeKey === key ? st.qeClose : NaN)); if (px > 0 && r.m.priceSource !== 'cost') s0 = (+r.h.qty || 0) * px; }
    } else if (r.type === 'mf') {
      if (boughtIn) s0 = r.invested;
      else { const mr = (CACHE.mfRef || {})[r.h.schemeCode]; const nv = mr && !mr.fail && (which === 'ytd' ? (mr.yeKey === key ? mr.ye : NaN) : (mr.qeKey === key ? mr.qe : NaN)); if (nv > 0 && r.m.hasPrice) s0 = (+r.h.units || 0) * nv; }
    } else if (r.type === 'fd') {
      const f = r.m.fd; if (!f || !f.maturityDate) return;
      if (+f.maturityDate <= start) return; // matured before the period: no change inside it
      s0 = boughtIn ? (+r.h.principal || 0) : C.fdValue(r.h, new Date(start)).current;
    }
    if (isFinite(s0) && s0 > 0) { v0 += s0; v1 += r.value; covered += Math.max(0, r.value); }
  });
  return { gain: v1 - v0, pct: v0 ? (v1 - v0) / v0 * 100 : NaN, cover: total ? covered / total * 100 : 0, label: which === 'ytd' ? `This year (${ref.year})` : `This quarter (Q${ref.quarter})` };
}
function yearlyReturn(rows) {
  const xr = A.portfolioXirr(rows.filter(r => { return !(r.type === 'stock' && r.h.position === 'short'); }));
  if (isFinite(xr.rate)) return { pct: xr.rate * 100, label: 'XIRR', sub: 'per year, from buy dates' };
  let inv = 0;
  let val = 0;
  rows.forEach(r => { if (r.invested > 0) { inv += r.invested; val += r.value; } });
  if (xr.avgDays >= 365 && inv > 0 && val > 0) return { pct: (Math.pow(val / inv, 365 / xr.avgDays) - 1) * 100, label: 'CAGR', sub: `approx., avg holding ${(xr.avgDays / 365).toFixed(1)} yrs` };
  return { pct: inv ? (val - inv) / inv * 100 : NaN, label: 'Total return', sub: 'simple (no buy dates)' };
}
function returnsSet(rows) { return { ytd: periodReturn(rows, 'ytd'), qtd: periodReturn(rows, 'qtd'), yr: yearlyReturn(rows) }; }
function retCell(label, pct, sub, gain) {
  return `<div><small>${esc(label)}</small><b>${(isFinite(pct) ? C.fmtPct(pct) : '—')}</b>${(isFinite(gain) && gain ? `<small>${sgn(gain, C.fmtShort)}</small>` : '')}<small>${esc(sub || '')}</small></div>`;
}
function heroReturnsHtml(rows) {
  const R = returnsSet(rows);
  const loading = !!statsJob || !!mfRefJob;
  const cov = p => { return isFinite(p.pct) ? (p.cover < 99 ? `covers ${Math.round(p.cover)}%` : 'all holdings') : (loading ? 'loading…' : 'no history yet'); };
  return `<div class="grid3 ret3">${retCell(R.ytd.label, R.ytd.pct, cov(R.ytd), R.ytd.gain)}${retCell(R.qtd.label, R.qtd.pct, cov(R.qtd), R.qtd.gain)}${retCell(`Yearly · ${R.yr.label}`, R.yr.pct, R.yr.sub)}</div>`;
}
// v2.7.8: split of net worth by asset class (stocks / mutual funds / FDs / other: PPF, EPF, NPS, gold, bonds...)
function classSplit(t) {
  const o = { stock: 0, mf: 0, fd: 0, sgb: 0, bond: 0, other: 0 };
  (t.rows || []).forEach(r => { o[C.viewClass(r.h)] += r.value || 0; }); // 2.14.6: SGBs / bonds have their own share
  return o;
}
function personReturnsCardHtml() {
  const ps = (S.persons || []).filter(p => { return personFolders(p.id).length; });
  const all = summarizeForRender({});
  const R0 = returnsSet(all.rows);
  const A0 = classSplit(all);
  const showOther = Math.abs(A0.other) >= 1;
  const cols = ['stock', 'mf', 'fd'].concat(['sgb', 'bond'].filter(k => { return Math.abs(A0[k]) >= 1; })).concat(showOther ? ['other'] : []);
  const splitTds = (sp, bold) => { return cols.map(k => { const v = sp[k]; return `<td class="num">${(Math.abs(v) >= 1 ? (bold ? `<b>${C.fmtShort(v)}</b>` : C.fmtShort(v)) : '<span class="muted">—</span>')}</td>`; }).join(''); };
  const retTds = R => { return ['ytd', 'qtd'].map(k => { return `<td class="num ${cls(R[k].pct)}" style="${heatBg(R[k].pct, 15)}">${(isFinite(R[k].pct) ? C.fmtPct(R[k].pct) : '—')}</td>`; }).join('') + '<td class="num ' + cls(R.yr.pct) + '">' + (isFinite(R.yr.pct) ? C.fmtPct(R.yr.pct) : '—') + '<small>' + esc(R.yr.label) + '</small></td>'; };
  let rowsH = `<tr class="fam-row"><td><b>👪 Whole family</b></td><td class="num"><b>${C.fmtShort(all.value)}</b></td><td class="num ${cls(all.dayChange)}">${sgn(all.dayChange, C.fmtShort)}</td><td class="num ${cls(all.pnl)}">${sgn(all.pnl, C.fmtShort)} (${C.fmtPct(all.pnlPct)})</td>${splitTds(A0, true)}${retTds(R0)}</tr>`;
  const inPerson = {};
  ps.forEach(p => {
    personFolders(p.id).forEach(m => { inPerson[m.id] = 1; });
    const t = personTotals(p.id); if (!t.rows.length) return; const R = returnsSet(t.rows);
    rowsH += `<tr data-person="${esc(p.id)}"><td><i class="dot" style="background:${esc(p.color || '#999')}"></i>${esc(p.name)}</td><td class="num">${C.fmtShort(t.value)}</td><td class="num ${cls(t.dayChange)}">${sgn(t.dayChange, C.fmtShort)}</td><td class="num ${cls(t.pnl)}">${sgn(t.pnl, C.fmtShort)} (${C.fmtPct(t.pnlPct)})</td>${splitTds(classSplit(t))}${retTds(R)}</tr>`;
  });
  // holdings in no person's folder (no folder, or a folder not under a main name) still count in the family total: show them so the rows add up
  const loose = all.rows.filter(r => { return !inPerson[r.memberId]; });
  if (loose.length) {
    const lt = { rows: loose, value: loose.reduce((s, r) => { return s + (r.value || 0); }, 0), invested: loose.reduce((s, r) => { return s + (r.invested || 0); }, 0), pnl: loose.reduce((s, r) => { return s + (r.pnl || 0); }, 0), dayChange: loose.reduce((s, r) => { return s + (r.dayChange || 0); }, 0) };
    if (Math.abs(lt.value) >= 1) rowsH += `<tr><td><i class="dot" style="background:#999"></i>Not under a name <small>${loose.length} holding${(loose.length > 1 ? 's' : '')} · Menu › Check accounts</small></td><td class="num">${C.fmtShort(lt.value)}</td><td class="num ${cls(lt.dayChange)}">${sgn(lt.dayChange, C.fmtShort)}</td><td class="num ${cls(lt.pnl)}">${sgn(lt.pnl, C.fmtShort)} (${C.fmtPct(lt.invested ? lt.pnl / lt.invested * 100 : 0)})</td>${splitTds(classSplit(lt))}${retTds(returnsSet(loose))}</tr>`;
  }
  const ref = A.periodRefs();
  const head = `<th>Person</th><th class="num">Total amount</th><th class="num">Today\'s profit</th><th class="num">Total profit</th><th class="num">Stocks</th><th class="num">MF</th><th class="num">FD</th>${(cols.indexOf('sgb') >= 0 ? '<th class="num">SGB</th>' : '')}${(cols.indexOf('bond') >= 0 ? '<th class="num">Bonds</th>' : '')}${(showOther ? '<th class="num">Other</th>' : '')}<th class="num">This year</th><th class="num">Q${ref.quarter}</th><th class="num">Yearly</th>`;
  return `<div class="card span2"><h3>Net worth &amp; returns <span class="muted small">family and each person</span></h3><div class="tbl-wrap"><table class="tbl ret-tbl"><thead><tr>${head}</tr></thead><tbody>${rowsH}</tbody></table></div><p class="hint">Net worth = Stocks + MF + FD${(cols.indexOf('sgb') >= 0 ? ' + SGB' : '')}${(cols.indexOf('bond') >= 0 ? ' + Bonds' : '')}${(showOther ? ' + Other (PPF, EPF, NPS, gold, bonds, property…)' : '')}. FDs count at today\'s value with interest accrued so far. This year = since 1 Jan ${ref.year}, this quarter = since the start of Q${ref.quarter} (calendar). Start values: stock month-end closes, fund NAVs and FD accrual on that day; holdings bought later start at cost; PPF / EPF and other assets without history are left out. Yearly = XIRR when buy dates exist, else CAGR / simple return.</p></div>`;
}

// ---------------- heatmaps: whole family / one person, green = gain, red = loss ----------------
var heatMode = 'day'; // 'day' (today's % change) | 'pnl' (overall P&L %)
var heatScope = 'stocks'; // 'stocks' | 'all' (every asset)
function heatItemsFor(rows, mode, scope, n) {
  const out = [];
  if (scope === 'all' || scope === 'mf' || scope === 'fd') {
    rows.forEach(r => {
      if (scope === 'mf' && r.type !== 'mf') return; if (scope === 'fd' && r.type !== 'fd') return;
      if (r.type === 'stock' || !(r.value > 0)) return;
      const dayOk = r.type === 'mf' && r.m.hasPrice && r.m.dayKnown !== false; // 3.12: no current NAV / previous NAV -> unknown, not 0
      const pct = mode === 'day' ? (dayOk ? r.dayChangePct : NaN) : r.pnlPct;
      // 3.12: column rows also show the NAV (funds) and today's ₹ change, or the overall ₹ P&L in Overall mode
      const amt = mode === 'day' ? (dayOk ? r.dayChange : NaN) : (r.m.priceSource === 'cost' && r.type === 'mf' ? NaN : r.pnl);
      out.push({ hid: r.id, label: r.type === 'fd' ? (r.h.bank || 'FD') + ' FD' : r.name, value: r.value, pct: pct, ltp: r.type === 'mf' && r.m.price > 0 ? r.m.price : NaN, ltpKind: r.type === 'mf' ? 'NAV' : '', amt: amt, day: mode === 'day',
        chg: mode === 'day' && dayOk ? unitMove(r.m.price, r.m.prevClose, true) : NaN }); // 3.14: today's NAV move per unit
    });
  }
  if (scope === 'all' || scope === 'stocks') {
    A.aggregateStocks(rows, CACHE.quotes, CACHE.stats).forEach(a => {
      if (!(a.value > 0)) return;
      const pct = a.priceSource === 'cost' ? NaN : (mode === 'day' ? a.dayPct : (a.invested ? a.pnl / a.invested * 100 : NaN));
      // 3.12: LTP + today's ₹ gain (qty x (price - prev close), summed over the family's rows; unknown day move -> '—')
      const amt = a.priceSource === 'cost' ? NaN : (mode === 'day' ? (isFinite(a.dayPct) ? a.dayChange : NaN) : a.pnl);
      out.push({ ys: a.ys, label: a.label || a.symbol, value: a.value, pct: pct, ltp: a.hasPrice && a.price > 0 ? a.price : NaN, ltpKind: 'LTP', amt: amt, day: mode === 'day',
        chg: mode === 'day' && a.priceSource !== 'cost' ? unitMove(a.price, a.prevClose, isFinite(a.dayPct)) : NaN }); // 3.14: today's ₹ move per share (LTP - prev close)
    });
  }
  return out.sort((a, b) => { return b.value - a.value; }).slice(0, n || 80);
}
function heatCap(mode) { return mode === 'day' ? 4 : 40; }
function heatCardHtml(id, scopeLock) {
  let segs = `<div class="seg heat-seg"><button type="button" data-hm="day" class="${(heatMode === 'day' ? 'on' : '')}">Today</button><button type="button" data-hm="pnl" class="${(heatMode === 'pnl' ? 'on' : '')}">Overall P&amp;L %</button></div>`;
  if (!scopeLock) segs += `<div class="seg heat-seg"><button type="button" data-hs="stocks" class="${(heatScope === 'stocks' ? 'on' : '')}">Stocks</button><button type="button" data-hs="all" class="${(heatScope === 'all' ? 'on' : '')}">All assets</button></div>`;
  const cap = heatCap(heatMode);
  return `<div class="card span2 heat-card"><h3>Heatmap · ${esc(scopeName())} <span class="muted small">size = value · red = loss, green = gain</span></h3><div class="heat-ctl">${segs}</div><div class="treemap" id="${id}"></div><div class="heat-legend"><span>-${cap}%</span><i></i><span>+${cap}%</span></div></div>`;
}
function bindHeatCard(el, id, rows, scopeLock) {
  drawTreemap($(`#${id}`, el), heatItemsFor(rows, heatMode, scopeLock || heatScope, 80), heatCap(heatMode));
  $$('[data-hm]', el).forEach(b => { b.onclick = () => { heatMode = b.getAttribute('data-hm'); S.settings.heatMode = heatMode; save(); render(true); }; });
  $$('[data-hs]', el).forEach(b => { b.onclick = () => { heatScope = b.getAttribute('data-hs'); S.settings.heatScope = heatScope; save(); render(true); }; });
}
// family heatmap: one tile per person (size = net worth, colour = overall P&L %, or today's change)
function familyHeatHtml() {
  const ps = (S.persons || []).filter(p => { return personFolders(p.id).length; });
  if (ps.length < 1) return '';
  return `<div class="card span2"><h3>Family heatmap <span class="muted small">each person · ${(heatMode === 'day' ? 'today' : 'overall P&amp;L %')} · tap to open</span></h3><div class="treemap fam-tm" id="famTm"></div></div>`;
}
function drawFamilyHeat(el) {
  const box = $('#famTm', el); if (!box) return;
  const items = (S.persons || []).map(p => {
    const t = personTotals(p.id); if (!(t.value > 0)) return null;
    return { pid: p.id, label: p.name, value: t.value, pct: personHeatPct(t) };
  }).filter(Boolean);
  drawTreemap(box, items, heatMode === 'day' ? 2 : 40);
}

// ---------------- stock-market hero banner (Home only) ----------------
// 2.19.3: the background is the real Nifty 50 chart of the latest session (Yahoo 5-min, range 5d so a closed day /
// holiday shows the last session); img/market-hero.svg stays underneath as the fallback until data arrives (or if it
// never does). Right: Nifty level + day change. Bottom: gold ticker (Nifty, Sensex, gold, silver). Fetching runs in the
// background with its own backoff and never re-renders the screen: only the hero's own nodes are updated.
var HERO = { busy: false, fails: 0, nextTry: 0, timer: null };
var HERO_TICK = [['^NSEI', 'NIFTY 50', 0], ['^BSESN', 'SENSEX', 0], ['IN:GOLD', 'GOLD ₹/10g', 1], ['IN:SILVER', 'SILVER ₹/kg', 1]];
function heroData() { return CACHE.hero || {}; }
function heroReduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.getAttribute('data-theme') === 'access'; } catch (e) { return false; } }
function heroTickQuote(sym) {
  const hd = heroData()[sym];
  const mq = window.Market && window.Market.state ? window.Market.state().Q[sym] : null;
  if (hd && isFinite(hd.price) && (!mq || !(mq.time > hd.time + 60000) || /^IN:/.test(sym))) return { price: hd.price, chg: hd.chg, pct: hd.pct };
  if (mq && isFinite(mq.price)) {
    // live-bar quote: for indices its change uses Yahoo's 1-day previous close, so take only the price when a session close is known
    if (hd && isFinite(hd.prevClose) && !/^IN:/.test(sym)) return { price: mq.price, prev: hd.day === HeroChart.istKey(mq.time || Date.now()) ? hd.prevClose : NaN };
    return { price: mq.price, prev: mq.prev, chg: mq.chg, pct: mq.pct, approx: !!mq.approx };
  }
  return null;
}
// 2.19.5: the gold ticker strip is gone; its quotes now sit on a gold rotating cube on the right
function heroFaceInner(t) {
  const it = HeroChart.tickerItem(t[1], heroTickQuote(t[0]), { rupee: !!t[2], dp: t[2] ? 0 : 2 });
  const arrow = it.dir > 0 ? '▲ ' : it.dir < 0 ? '▼ ' : '';
  return { cls: it.dir > 0 ? 'up' : it.dir < 0 ? 'dn' : '', price: it.price, chg: it.chg ? arrow + it.chg.replace(/^[+−]/, '') + (it.pct ? ` (${it.pct})` : '') : '', short: it.pct ? arrow + it.pct : (it.chg ? arrow + it.chg : '') };
}
function heroPortfolioData() {
  if (!S.settings.heroPortfolio || !isScoped()) return null;
  const t = memberFilter ? C.summarize(S, ctx(), { memberId: memberFilter }) : personTotals(personFilter);
  return { name: scopeName(), accounts: memberFilter ? 1 : personFolders(personFilter).length, value: t.value, day: t.dayChange, dayPct: t.dayChangePct };
}
function heroPortfolioFaceHtml(p) {
  if (!p) return '';
  const change = sgn(p.day, C.fmtShort);
  const pct = C.fmtPct(p.dayPct);
  const full = change + ' · ' + pct;
  return `<button type="button" class="mc-face mc-f4" data-portfolio-face data-ci="4" aria-label="${esc(p.name)} portfolio summary" title="Open family portfolio"><small class="mq-n">${esc(p.name)} · PORTFOLIO</small><b class="mq-p" data-amt>${esc(C.fmtShort(p.value))}</b><span class="mq-c ${cls(p.day)}"><span class="mq-full" data-amt>${esc(full)}</span><span class="mq-short" data-amt>${esc(full)}</span></span><small class="mq-t">${p.accounts} account${(p.accounts === 1 ? '' : 's')} · ${esc(dayWord())}</small></button>`;
}
function heroCubeHtml() {
  const s = heroData()['^NSEI'];
  const open = C.isMarketOpen();
  const sess = s ? HeroChart.sessionLabel(s, open && s.day === HeroChart.istKey(Date.now())) : (HERO.fails ? 'Chart unavailable' : 'Loading…');
  const portfolio = heroPortfolioData();
  let faces = HERO_TICK.map((t, i) => {
    const f = heroFaceInner(t);
    return `<button type="button" class="mc-face mc-f${i}${(i === 0 ? ' on' : '')}" data-cf="${esc(t[0])}" data-ci="${i}" aria-label="Open ${esc(t[1])} quote"${(i ? ' tabindex="-1" aria-hidden="true"' : '')}><small class="mq-n">${esc(t[1])}</small><b class="mq-p">${esc(f.price)}</b><span class="mq-c ${f.cls}"><span class="mq-full">${esc(f.chg)}</span><span class="mq-short">${esc(f.short)}</span></span>${(i === 0 ? `<small class="mq-t">${esc(sess)}</small>` : '')}</button>`;
  }).join('');
  if (portfolio) faces += heroPortfolioFaceHtml(portfolio);
  return `<div class="mh-cubebox" role="group" aria-label="Market quotes${(portfolio ? ' and selected portfolio' : '')}"><div class="mh-cube" style="--n:0">${faces}</div><div class="mc-dots" aria-hidden="true">${facesDotsHtml(portfolio)}</div></div>`;
}
function facesDotsHtml(portfolio) { return HERO_TICK.concat(portfolio ? [null] : []).map((_, i) => { return `<i class="${(i === 0 ? 'on' : '')}"></i>`; }).join(''); }
function heroChartSvg() {
  const s = heroData()['^NSEI'];
  const p = s && s.points ? HeroChart.chartPaths(s, 1000, 300, 26, 34) : null;
  if (!p) return '';
  return `<svg class="mh-chart ${(p.up ? 'up' : 'dn')}" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><linearGradient id="mhFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".42"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>${(isFinite(p.prevY) ? `<line class="mh-prev" x1="0" x2="1000" y1="${p.prevY}" y2="${p.prevY}"/>` : '')}<path class="mh-area" d="${p.area}" fill="url(#mhFill)"/><path class="mh-line" d="${p.line}"/></svg>`;
}
function heroStatusHtml() {
  const d = new Date();
  const open = C.isMarketOpen();
  return `<span class="mh-dot${(open ? ' on' : '')}"></span>${esc(HeroChart.statusLine(Date.now(), open, window.Holidays))} · ${esc(d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }))}`;
}
function heroBannerHtml() {
  const chart = heroChartSvg();
  setTimeout(heroKick, 0);
  return `<div class="mkt-hero span2${(chart ? ' has-chart' : '')}" id="mktHero"><img src="img/market-hero.svg" alt="" class="mkt-hero-img" width="1200" height="360"><div class="mh-chartbox">${chart}</div><div class="mh-body"><div class="mkt-hero-txt"><div class="mh-name"><span class="mh-gold">${esc(APP_NAME)}</span></div><div class="mh-sub">${esc(APP_FAMILY)}</div><div class="mh-meta">${heroStatusHtml()}</div></div>${heroCubeHtml()}</div></div>`;
}
// repaint only the hero's own nodes (no screen re-render)
function heroPaint() {
  const el = $('#mktHero');if (!el) return;
  const chart = heroChartSvg();
  const box = $('.mh-chartbox', el);
  if (box && chart && box.innerHTML !== chart) box.innerHTML = chart;
  el.classList.toggle('has-chart', !!chart);
  const m = $('.mh-meta', el);if (m) m.innerHTML = heroStatusHtml();
  try { dialPaint(); } catch (e) { }
  // update each cube face in place (text only, no re-render, rotation keeps running)
  HERO_TICK.forEach(t => {
    const f = heroFaceInner(t);
    $$(`[data-cf="${t[0]}"]`, el).forEach(n => {
      const p = $('.mq-p', n);
      const c = $('.mq-c', n);
      const cf = $('.mq-full', n);
      const cs = $('.mq-short', n);
      if (p && p.textContent !== f.price) p.textContent = f.price;
      if (cf && cf.textContent !== f.chg) cf.textContent = f.chg;
      if (cs && cs.textContent !== f.short) cs.textContent = f.short;
      if (c) { c.classList.toggle('up', f.cls === 'up'); c.classList.toggle('dn', f.cls === 'dn'); }
    });
  });
  const portfolio = heroPortfolioData();
  const pf = $('[data-portfolio-face]', el);
  if (pf && portfolio) {
    const pp = $('.mq-p', pf);
    const pc = $('.mq-c', pf);
    const pfull = $('.mq-full', pf);
    const pshort = $('.mq-short', pf);
    const change = sgn(portfolio.day, C.fmtShort);
    const pct = C.fmtPct(portfolio.dayPct);
    const full = change + ' · ' + pct;
    if (pp) pp.textContent = C.fmtShort(portfolio.value);
    if (pfull) pfull.textContent = full;
    if (pshort) pshort.textContent = full;
    if (pc) { pc.classList.toggle('up', portfolio.day > 0); pc.classList.toggle('dn', portfolio.day < 0); }
  }
  const st = $('.mc-f0 .mq-t', el);
  const s0 = heroData()['^NSEI'];
  if (st) st.textContent = s0 ? HeroChart.sessionLabel(s0, C.isMarketOpen() && s0.day === HeroChart.istKey(Date.now())) : (HERO.fails ? 'Chart unavailable' : 'Loading…');
}
// 2.19.5: gold cube - turns to the next face every 3.5 s; pauses on hover / touch / keyboard focus / hidden tab.
// Reduced motion or High Contrast: no turning, the four faces sit as a 2 x 2 grid (all tappable).
var HERO_CUBE_MS = 3500;
function heroBind(el) {
  if (el.getAttribute('data-hb')) return;el.setAttribute('data-hb', '1');
  const box = $('.mh-cubebox', el);
  const cube = box && $('.mh-cube', box);
  if (!cube) return;
  const faces = $$('.mc-face', cube);
  const dots = $$('.mc-dots i', box);
  let n = 0;
  let hold = 0;
  let rel = null;
  let tm = null;
  // one handler on the box: 3D hit-testing can land on the box instead of the turning face, so a tap anywhere on the
  // cube opens the face in front (in the 2 x 2 grid, the face tapped); Enter / Space on a face bubbles here too
  box.addEventListener('click', e => {
    let f = e.target && e.target.closest ? e.target.closest('.mc-face') : null;
    if (!f || (!box.classList.contains('static') && !f.classList.contains('on'))) f = box.classList.contains('static') ? null : $('.mc-face.on', cube);
    if (f && f.hasAttribute('data-portfolio-face')) { setTab('family'); return; }
    const t = f ? HERO_TICK[+f.getAttribute('data-ci')] : null;
    if (t && window.Market) window.Market.openQuote(t[0], t[1].replace(/ ₹.*$/, ''));
  });
  const still = () => { return heroReduced(); };
  const show = () => {
    const i = ((n % faces.length) + faces.length) % faces.length;
    const st = still();
    box.classList.toggle('static', st);
    cube.style.setProperty('--n', st ? 0 : n);
    faces.forEach((f, k) => {
      const on = st || k === i; f.classList.toggle('on', k === i);
      if (on) { f.removeAttribute('tabindex'); f.removeAttribute('aria-hidden'); } else { f.setAttribute('tabindex', '-1'); f.setAttribute('aria-hidden', 'true'); }
    });
    dots.forEach((d, k) => { d.classList.toggle('on', k === i); });
  };
  let tick = () => {
    if (!box.isConnected) { clearInterval(tm); return; }
    if (hold || document.hidden || still()) { show(); return; }
    n++; show();
  };
  const on = () => { clearTimeout(rel); hold = 1; box.classList.add('hold'); };
  const off = ms => { clearTimeout(rel); rel = setTimeout(() => { hold = 0; box.classList.remove('hold'); }, ms || 0); };
  box.addEventListener('mouseenter', on);box.addEventListener('mouseleave', () => { off(0); });
  box.addEventListener('touchstart', on, { passive: true });
  box.addEventListener('touchend', () => { off(2500); });box.addEventListener('touchcancel', () => { off(2500); });
  box.addEventListener('focusin', on);box.addEventListener('focusout', () => { off(0); });
  function layoutFaces() {
    const ch = parseFloat(getComputedStyle(box).getPropertyValue('--ch')) || 84;
    const step = 360 / faces.length;
    const depth = ch / (2 * Math.tan(Math.PI / faces.length));
    cube.style.setProperty('--step', step + 'deg');
    faces.forEach((f, i) => { f.style.transform = 'rotateX(' + (-step * i) + 'deg) translateZ(' + depth.toFixed(2) + 'px)'; });
  }
  const resize = () => { layoutFaces(); };
  window.addEventListener('resize', resize, { passive: true });
  const oldTick = tick;
  tick = () => { if (!box.isConnected) { clearInterval(tm); window.removeEventListener('resize', resize); return; } oldTick(); };
  layoutFaces();show();tm = setInterval(tick, HERO_CUBE_MS);
}
function heroSchedule(ms) { clearTimeout(HERO.timer); HERO.timer = setTimeout(heroKick, Math.max(1000, ms)); }
function heroKick() {
  const el = $('#mktHero');if (!el) return;
  heroBind(el);heroPaint();
  if (HERO.busy || document.hidden) return;
  const now = Date.now();
  const open = C.isMarketOpen();
  const hd = heroData();
  const at = hd.at || 0;
  if (now < HERO.nextTry) return heroSchedule(HERO.nextTry - now);
  // 6.04: a cached session that stops before that day's close (saved at 3:20 pm, opened at 3:40 pm) or is from an older day than the latest session is refetched
  const cs = hd['^NSEI'];
  const closeMs = cs && cs.day ? Date.parse(cs.day + 'T15:30:00+05:30') : 0;
  const cutShort = !!(cs && closeMs && now > closeMs && !(cs.time >= closeMs - 6 * 60000));
  const fresh = cs && !cutShort && now - at < (open ? 90000 : 15 * 60000) && !(open && cs.day !== HeroChart.istKey(now));
  if (fresh) return heroSchedule((open ? 90000 : 15 * 60000) - (now - at));
  HERO.busy = true;
  const got = {};
  const one = sym => {
    return yahoo(`/v8/finance/chart/${encodeURIComponent(sym)}?range=5d&interval=5m`).then(t => { got[sym] = HeroChart.parseSession(t); }, () => { });
  };
  // one after the other: keeps the free relay's per-minute budget for the rest of the app
  one('^NSEI').then(() => { return one('^BSESN'); }).then(() => {
    HERO.busy = false;
    if (got['^NSEI'] || got['^BSESN']) {
      const h = Object.assign({}, CACHE.hero || {}, got, { at: Date.now() });
      if (h['^BSESN']) { h['^BSESN'] = Object.assign({}, h['^BSESN']); delete h['^BSESN'].points; } // only the Nifty chart is drawn
      CACHE.hero = h; saveCache(); HERO.fails = 0; HERO.nextTry = 0;
    } else {
      HERO.fails++; HERO.nextTry = Date.now() + Math.min(15 * 60000, 30000 * Math.pow(2, Math.min(HERO.fails - 1, 5))); // 30 s, 1, 2, 4, 8, 15 min
    }
    heroPaint();
    heroSchedule(HERO.nextTry ? HERO.nextTry - Date.now() : (C.isMarketOpen() ? 90000 : 15 * 60000));
  });
}
document.addEventListener('market:paint', () => { if ($('#mktHero')) heroPaint(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#mktHero')) heroKick(); });
