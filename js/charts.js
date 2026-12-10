/* Tiny canvas charts: donut + line with touch crosshair */
((() => {
  'use strict';
  const PALETTE_DEF = ['#3d6bff', '#00b894', '#f39c12', '#e17055', '#a685ff', '#00cec9', '#fd79a8', '#6c5ce7', '#2ecc71', '#e84393', '#0984e3', '#d63031', '#fdcb6e', '#16a085', '#8e44ad', '#ff7f50'];
  let PALETTE = PALETTE_DEF;

  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  // 6.24: the theme's chart ramp, read from the stylesheet every time it is asked for. Before this, Charts.PALETTE was a
  // snapshot of the default palette taken when the file loaded, so the bars, the legends and the donut items drawn by the
  // screens (sector allocation, member split, top holdings) stayed in the old blue palette even when a theme set its own.
  function themePalette() {
    const pal = (cssVar('--pal') || '').split(',').map((x) => { return x.trim(); }).filter(Boolean);
    return pal.length ? pal : PALETTE_DEF;
  }

  function setup(canvas, w, h) {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function donut(canvas, items, opts) {
    opts = opts || {};
    const size = opts.size || 130;
    const ctx = setup(canvas, size, size);
    const total = items.reduce((a, b) => { return a + Math.max(0, b.value); }, 0);
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 2;
    const ir = r * 0.62;
    ctx.clearRect(0, 0, size, size);
    if (!total) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.arc(cx, cy, ir, 0, Math.PI * 2, true);
      ctx.fillStyle = cssVar('--card2'); ctx.fill(); return;
    }
    let a = -Math.PI / 2;
    const style = cssVar('--donut');
    const glow = parseFloat(cssVar('--chart-glow')) || 0;
    PALETTE = themePalette(); // 4.17: Soft Glass palette, 6.24: any theme's own ramp
    if (style === 'glass') {
      const gl = size * 0.2, gr = size / 2 - gl / 2 - 3, gn = items.filter((it) => it.value > 0).length, gg = gn > 1 ? 0.07 : 0;
      ctx.lineWidth = gl; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.arc(cx, cy, gr, 0, Math.PI * 2); ctx.strokeStyle = cssVar('--ring-track') || cssVar('--card2'); ctx.stroke();
      items.forEach((it, i) => {
        const v = Math.max(0, it.value); if (!v) return;
        const sw = v / total * Math.PI * 2, s0 = a + gg / 2; let s1 = a + sw - gg / 2; if (s1 <= s0) s1 = s0 + 0.001;
        ctx.beginPath(); ctx.arc(cx, cy, gr, s0, s1); ctx.strokeStyle = it.color || PALETTE[i % PALETTE.length]; ctx.stroke();
        a += sw;
      });
    } else if (style === 'ring') {
      const lw = Math.max(8, size * 0.11);
      const rr = size / 2 - lw / 2 - Math.max(3, glow / 2);
      ctx.lineWidth = lw;ctx.lineCap = 'round';
      ctx.beginPath();ctx.arc(cx, cy, rr, 0, Math.PI * 2);ctx.strokeStyle = cssVar('--ring-track') || cssVar('--card2');ctx.stroke();
      const n = items.filter(it => { return it.value > 0; }).length;
      const gap = n > 1 ? Math.min(0.12, lw / rr) : 0;
      items.forEach((it, i) => {
        const v = Math.max(0, it.value);if (!v) return;
        const sweep = v / total * Math.PI * 2;
        const s0 = a + gap / 2;
        let s1 = a + sweep - gap / 2;
        if (s1 <= s0) { s1 = s0 + 0.001; }
        const col = it.color || PALETTE[i % PALETTE.length];
        ctx.save();if (glow) { ctx.shadowColor = col; ctx.shadowBlur = glow; }
        ctx.beginPath();ctx.arc(cx, cy, rr, s0, s1);ctx.strokeStyle = col;ctx.stroke();ctx.restore();
        a += sweep;
      });
      ctx.lineCap = 'butt';
    } else items.forEach((it, i) => {
      const v = Math.max(0, it.value); if (!v) return;
      const sweep = v / total * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx, cy, r, a, a + sweep); ctx.arc(cx, cy, ir, a + sweep, a, true); ctx.closePath();
      ctx.fillStyle = it.color || PALETTE[i % PALETTE.length];
      if (glow) { ctx.save(); ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = glow; ctx.fill(); ctx.restore(); } else ctx.fill();
      a += sweep;
    });
    if (opts.center) {
      ctx.fillStyle = cssVar('--text'); ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(opts.center, cx, cy);
    }
  }

  function line(canvas, series, opts) {
    opts = opts || {};
    const w = canvas.parentNode.clientWidth || 320;
    const h = opts.height || 220;
    const ctx = setup(canvas, w, h);
    const pad = { l: 6, r: 6, t: 24, b: 20 };
    ctx.clearRect(0, 0, w, h);
    if (!series || series.length < 2) {
      ctx.fillStyle = cssVar('--muted'); ctx.font = '13px system-ui'; ctx.textAlign = 'center';
      // 2.19.6: opts.loading = a chart is on its way (faint baseline + text), otherwise "No chart data"
      if (opts.loading) {
        ctx.strokeStyle = cssVar('--line'); ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(pad.l, h * 0.62); ctx.lineTo(w - pad.r, h * 0.62); ctx.stroke(); ctx.setLineDash([]);
      }
      canvas.ontouchstart = canvas.ontouchmove = canvas.ontouchend = canvas.onmousemove = canvas.onmouseleave = null;
      if (opts.tip) opts.tip.textContent = '';
      ctx.fillText(opts.empty || (opts.loading ? 'Loading chart…' : 'No chart data'), w / 2, h / 2); return;
    }
    const xs = series.map(p => { return p[0]; });
    const ys = series.map(p => { return p[1]; });
    let minY = Math.min.apply(null, ys);
    let maxY = Math.max.apply(null, ys);
    if (opts.baseline !== undefined && isFinite(opts.baseline)) { minY = Math.min(minY, opts.baseline); maxY = Math.max(maxY, opts.baseline); }
    if (minY === maxY) { minY -= 1; maxY += 1; }
    const span = maxY - minY;minY -= span * 0.05;maxY += span * 0.05;
    const minX = xs[0];
    const maxX = xs[xs.length - 1];
    function X(x) { return pad.l + (x - minX) / (maxX - minX || 1) * (w - pad.l - pad.r); }
    function Y(y) { return pad.t + (1 - (y - minY) / (maxY - minY)) * (h - pad.t - pad.b); }
    const up = ys[ys.length - 1] >= (opts.baseline !== undefined ? opts.baseline : ys[0]);
    const col = up ? cssVar('--gain') : cssVar('--loss');
    // grid
    ctx.strokeStyle = cssVar('--line');ctx.lineWidth = 1;
    for (let g = 0; g <= 3; g++) { const gy = pad.t + g * (h - pad.t - pad.b) / 3; ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(w - pad.r, gy); ctx.stroke(); }
    if (opts.baseline !== undefined && isFinite(opts.baseline)) {
      ctx.setLineDash([4, 4]); ctx.strokeStyle = cssVar('--muted'); ctx.beginPath(); ctx.moveTo(pad.l, Y(opts.baseline)); ctx.lineTo(w - pad.r, Y(opts.baseline)); ctx.stroke(); ctx.setLineDash([]);
    }
    // area
    const grad = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
    grad.addColorStop(0, col + '55');grad.addColorStop(1, col + '00');
    ctx.beginPath();
    series.forEach((p, i) => { if (i) ctx.lineTo(X(p[0]), Y(p[1])); else ctx.moveTo(X(p[0]), Y(p[1])); });
    ctx.lineTo(X(maxX), h - pad.b);ctx.lineTo(X(minX), h - pad.b);ctx.closePath();
    ctx.fillStyle = grad;ctx.fill();
    ctx.beginPath();
    series.forEach((p, i) => { if (i) ctx.lineTo(X(p[0]), Y(p[1])); else ctx.moveTo(X(p[0]), Y(p[1])); });
    ctx.strokeStyle = col;ctx.lineWidth = 2;ctx.lineJoin = 'round';
    const lg = parseFloat(cssVar('--chart-glow')) || 0;
    if (lg) { ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = lg; ctx.stroke(); ctx.restore(); } else ctx.stroke();
    // labels
    ctx.fillStyle = cssVar('--muted');ctx.font = '11px system-ui';ctx.textAlign = 'right';
    const fmt = opts.fmtY || (v => { return v.toFixed(2); });
    ctx.fillText(`H ${fmt(Math.max.apply(null, ys))}`, w - pad.r, 14);
    ctx.textAlign = 'left';
    const fx = opts.fmtX || (t => { return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); });
    ctx.fillText(fx(minX), pad.l, h - 5);
    ctx.textAlign = 'right';ctx.fillText(fx(maxX), w - pad.r, h - 5);
    ctx.textAlign = 'center';ctx.fillText(`L ${fmt(Math.min.apply(null, ys))}`, w / 2, h - 5);

    // touch crosshair
    const tip = opts.tip;
    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    function show(clientX) {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      let best = 0;
      let bd = 1e9;
      for (let i = 0; i < series.length; i++) { const d = Math.abs(X(series[i][0]) - x); if (d < bd) { bd = d; best = i; } }
      const p = series[best];
      ctx.putImageData(snapshot, 0, 0);
      const dpr = window.devicePixelRatio || 1;ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.strokeStyle = cssVar('--muted');ctx.lineWidth = 1;ctx.beginPath();ctx.moveTo(X(p[0]), pad.t);ctx.lineTo(X(p[0]), h - pad.b);ctx.stroke();
      ctx.beginPath();ctx.arc(X(p[0]), Y(p[1]), 4, 0, Math.PI * 2);ctx.fillStyle = col;ctx.fill();
      if (tip) tip.textContent = (opts.fmtTip ? opts.fmtTip(p) : fmt(p[1]));
    }
    function hide() { ctx.putImageData(snapshot, 0, 0); if (tip) tip.textContent = opts.defaultTip || ''; }
    canvas.ontouchstart = canvas.ontouchmove = e => { if (e.touches[0]) show(e.touches[0].clientX); };
    canvas.ontouchend = hide;
    canvas.onmousemove = e => { show(e.clientX); };
    canvas.onmouseleave = hide;
    if (tip) tip.textContent = opts.defaultTip || '';
  }

  window.Charts = { donut: donut, line: line };
  // a getter, so every screen that asks Charts.PALETTE gets the ramp of the theme that is on screen now
  Object.defineProperty(window.Charts, 'PALETTE', { get: themePalette, enumerable: true });
}))();
