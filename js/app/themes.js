/* MarketView · Settings › Theme page (loaded on demand)
 * Split from the old single js/app.js in 3.13. Classic script: its top-level functions and variables are globals shared with
 * the other js/app/*.js files (load order is in index.html; screens marked "on demand" are loaded by js/app/lazy.js). */
'use strict';
// ================= Themes screen (opened from Settings) =================
var THEME_KITS = [['auto', 'Default', 'Classic look, light or dark with your phone'], ['mint', 'Mint', 'Light fintech: mint-to-teal cards, charcoal top bar'], ['navy', 'Midnight', 'Navy side menu, green cards, orange chips'], ['atom', 'Atom', 'Charcoal top, white rounded cards, mint-to-teal buttons'], ['aurora', 'Aurora Glass', 'Deep blue glass, cyan-violet accents and rounded controls'], ['carbon', 'Carbon Lime', 'Dark minimal shell with lime highlights and geometric type'], ['blossom', 'Blossom', 'Soft pink paper cards, coral actions and Poppins type'], ['cobalt', 'Cobalt Paper', 'Clean blue editorial cards, cyan accents and Montserrat type'], ['harbor', 'Harbor', 'Green and blue, rounded cards and Poppins type (restored)'],
  ['ledger', 'Ledger Paper', 'Cream paper, serif type, ink rules: an old-school ledger'], ['terminal', 'Terminal', 'Green phosphor on black, monospace, blinking cursor'],
  ['royal', 'Royal Gold', 'Deep navy, gold hairlines, elegant serif headings'], ['sakura', 'Sakura Pop', 'Pastel pink, round and bouncy, friendly type'], ['cyber', 'Cyber Edge', 'Neon yellow and cyan, cut corners, condensed caps'],
  ['nordic', 'Nordic Frost', 'Calm frosty blues, quiet shadows, easy on the eyes'], ['solar', 'Solar Flare', 'Bold orange, thick outlines, hard shadows that press in'],
  ['saffron', 'Saffron Ivory', 'Warm ivory, saffron + maroon, Hindi-friendly Mukta type'], ['slate', 'Monsoon Slate', 'Flat dark blue-grey, teal + amber, easy night reading'], ['access', 'High Contrast', 'Black / white / yellow, big type, thick outlines, no animation'],
  ['wallet', 'Wallet Night', 'Slate-navy stacked cards, vivid orange glow, bold caps'], ['coral', 'Coral Teal', 'Coral header sheet, white cards, teal buttons, amber badges'],
  ['lavsoft', 'Lavender Soft', 'Soft neumorphic lavender, purple cards, coral round buttons'], ['graphite', 'Graphite Neon', 'Charcoal raised panels, mint + amber glowing lines, techno type'],
  ['mgold', 'Midnight Gold', 'Blue-black, golden glow and mountain, thin gold numbers'],
  ['forest', 'Forest Leaf', 'Sage and forest green, leaf and tan tiles, orange button'], ['vcream', 'Vision Cream', 'Warm off-white, white cards, orange and emerald cards'],
  ['neuteal', 'Neu Teal', 'Soft neumorphic blue-grey, inset fields, teal-blue buttons'], ['pearl', 'Pearl Glow', 'Pale pearl slab, deep-navy pills, warm peach glow'],
  ['lilac', 'Lilac Docs', 'Lavender soft-clay cards, deep indigo cards, bright icons'], ['ocean', 'Ocean Glass', 'Navy-to-periwinkle, frosted glass panels, yellow buttons'],
  ['sage', 'Sage Productive', 'Pale sage, white cards, dark-teal cards, orange ring'], ['orix', 'Orix', 'Warm grey page, dark purple cards, sand and peach tiles'],
  ['mintneu', 'Mint Neu', 'Soft neumorphic light grey, mint pill buttons that glow, mint focus ring'], ['frostglass', 'Frost Glass', 'Frosted blue-grey glass, navy menu, teal / ice / lavender tiles'],
  ['grglow', 'Graphite Glow', 'Dark graphite, raised pills, glowing blue ON / red OFF toggles'], ['clay', 'Clay Icons', 'White clay, round icon tiles with soft long shadows'],
  ['neonring', 'Neon Ring', 'Dark navy, icon tiles with purple, teal, pink and orange gradient rings'], ['dusk', 'Lavender Dusk', 'Dark-to-lavender frosted glass, soft blue glow'],
  ['chgold', 'Charcoal Gold', 'Charcoal glass, navy buttons with blue glow, gold outlines'],
  ['softglass', 'Soft Glass Frost (light)', 'Frosted glass cards, blue-grey and teal, soft 3D tiles'], ['softglassnight', 'Soft Glass Frost (dark)', 'Dark navy glass, teal and lavender tiles'],
  ['softglassrose', 'Soft Glass Rose (light)', 'Frosted glass cards, rose and peach, soft 3D tiles'], ['softglassrosenight', 'Soft Glass Rose (dark)', 'Dark plum glass, rose and peach tiles'],
  ['softglassjade', 'Soft Glass Jade (light)', 'Frosted glass cards, emerald and sage, soft 3D tiles'], ['softglassjadenight', 'Soft Glass Jade (dark)', 'Dark green glass, emerald and lime tiles'],
  ['editorial', 'Editorial Ivory (light)', 'Ivory paper, serif display type, crimson and brass: a premium editorial look'], ['editorialnight', 'Editorial Ink (dark)', 'Dark ink paper, gold serif, calm editorial night reading'],
  ['railday', 'Rail Day (dark rail, light cards)', 'Light page, white soft-square cards, dark rail menu and hero, amber accents'], ['emberglass', 'Ember Glass (dark)', 'Frosted glass cards over a dark fire glow, glass side menu, amber accents'], ['greenglass', 'Green Steps Glass (dark)', 'Dark green glass cards on a numbered step rail, glowing green edges'], ['amber3d', 'Amber Night 3D (dark)', 'Black page, big amber soft-3D hero, dark raised cards, amber pill buttons'], ['neoblocks', 'Neo Blocks (dark)', 'Dark navy neumorphic tiles in orange, teal, purple and pink blocks'], ['silveredge', 'Silver Edge (dark)', 'Brushed silver side menu and edge panel strip on a dark metal page'], ['icedial', 'Ice Dial (light blue)', 'Light blue neumorphic, round P&L dial with a dark face, round buttons'], ['sandring', 'Sand Ring (warm)', 'Warm sand neumorphic, ring gauge for todays move, round buttons'], ['mintarc', 'Mint Arc (green)', 'Mint neumorphic, half-circle arc gauge, round-square buttons'], ['lavpill', 'Lavender Pill (soft)', 'Lavender neumorphic, pill-shaped cards and tabs, pill progress bar for todays move'], ['graphiteknob', 'Graphite Knob (light grey)', 'Light graphite neumorphic, brushed-metal knob gauge, red dot accent'], ['icesquircle', 'Ice Squircle (blue + orange)', 'Ice blue neumorphic, big squircle cards with pressed wells, orange action buttons'], ['onyxgold', 'Onyx Gold (dark)', 'Black and gold: gradient KPI cards, gold buttons, dark raised cards'], ['slatenavy', 'Slate Navy (light)', 'Grey and navy: white cards, navy gradient KPI cards and buttons'], ['dusksunset', 'Dusk Sunset (dark)', 'Plum dusk with orange, rose and purple KPI cards'], ['harborbeige', 'Harbor Beige (light)', 'Slate blue with beige: calm cards, beige buttons'], ['prismdark', 'Prism (dark)', 'Charcoal with teal, purple and orange KPI cards'], ['meadowcoral', 'Meadow Coral (light)', 'Warm white with coral, green and yellow KPI cards'],
  // 6.24: five themes from his five reference pictures, in the order he sent them
  ['rosecream', 'Rose & Cream (light)', 'Deep rose and off-white: soft cards, pill buttons, blush charts'],
  ['maroonglass', 'Maroon Glass (dark)', 'Near-black page, deep red glass cards, one glowing red ring'],
  ['bronzepaper', 'Bronze Paper (light)', 'Cream paper, bronze charts and serif headings: a printed report'],
  ['navyteal', 'Navy Teal (dark)', 'Navy cards with a teal edge light, cyan charts'],
  ['tangerine', 'Tangerine (light)', 'White cards on warm grey, one orange hero, thin orange rings']];
function themesPickerHtml() {
  const cur = S.settings.theme || 'auto';
  const grid = list => {
    return `<div class="thp-grid">${list.map(k => {
  return '<button type="button" class="thp thp-' + (k[0] === 'auto' ? 'default' : k[0]) + (cur === k[0] ? ' on' : '') + '" data-thk="' + k[0] + '" aria-pressed="' + (cur === k[0]) + '">' + newDot(`th-${k[0]}`) + '<span class="thp-m"><i class="h"></i><i class="c"></i><i class="l1"></i><i class="l2"></i><i class="s"></i></span><b>' + esc(k[1]) + (cur === k[0] ? ' ✓' : '') + '</b><small>' + esc(k[2]) + '</small></button>';
}).join('')}</div>`;
  };
  // 6.24: the oldest flat colour-swap themes are unlisted (THEME_HIDDEN in common.js). Their CSS and their entries
  // stay in the build, so bringing one back is one line, and the theme he is using right now is always shown even if
  // it is on the hidden list, so a phone can never lose the theme it is on.
  const listed = THEME_KITS.filter(k => { return THEME_HIDDEN.indexOf(k[0]) < 0 || k[0] === cur; });
  const nw = listed.filter(k => { return NEW_THEMES.indexOf(k[0]) >= 0; });
  const old = listed.filter(k => { return NEW_THEMES.indexOf(k[0]) < 0; });
  return blockHtml('newthemes', '✨ New themes', grid(nw), nw.length + ' themes added in 6.24, from your five reference images') + blockHtml('oldthemes', 'Older themes', grid(old), old.length + ' themes, Default first');
}
function themeSummary() {
  const T = window.ThemeOpts;
  const st = S.settings;
  const f = T ? T.find(T.FONTS, st.font || '')[1] : '';
  return themeInfo(st.theme)[1] + ' · ' + layoutInfo(layoutName())[1] + ' layout · ' + menuLayoutInfo(menuLayout())[1] + (f && st.font ? ` · ${f}` : '');
}
// ================= 2.13.0: Settings > Theme: every appearance option on one page =================
// Sections: colour theme kits + all colour themes, grid / layout, navigation (phone + laptop sidebar), font,
// background pattern, card style + corners, data style. Each tap changes one setting, applies it through CSS
// attributes / classes and marks the choice in place: no whole-screen re-render and no Drive upload per tap.
var TP_SECS = [['3d', '3D'], ['colour', 'Colour'], ['layout', 'Grid / layout'], ['nav', 'Navigation'], ['font', 'Font'], ['pattern', 'Pattern'], ['style', 'Style']];
function tpOpt(key, v, cur, inner, extra) {
  const on = (cur || '') === (v || '');
  return `<button type="button" class="tp-opt${(extra ? ` ${extra}` : '')}${(on ? ' on' : '')}" data-tp="${key}" data-v="${esc(v)}" aria-pressed="${on}">${inner}</button>`;
}
function sw3dHtml(on) { return `<button type="button" id="sw3d" class="sw3d${(on ? ' on' : '')}" role="switch" aria-checked="${(on ? 'true' : 'false')}" aria-label="3D style"><span class="sw3d-lbl">${(on ? 'ON' : 'OFF')}</span><i class="sw3d-knob"><b></b></i></button>`; }
function themesPageHtml() {
  const T = window.ThemeOpts;
  const st = S.settings;
  const cur = st.theme || 'auto';
  const ti = themeInfo(cur);
  const sw = ti[4];
  let x = '';
  x += `<div class="card"><div class="th-now"><span class="th-sw" style="background:linear-gradient(135deg,${sw[1]},${sw[2]})"></span><div class="grow"><small class="muted">Theme now</small><div style="font-weight:800;font-size:17px" id="tpNow">${esc(cur === 'auto' ? 'Default' : ti[1])}</div></div><button type="button" class="btn sm ghost" id="tpReset">Reset extras</button></div><p class="hint" style="margin-bottom:0">Everything about the look is here: colour theme, grid / layout, navigation menu, font, background pattern and card style. Tap to apply; it is saved on this device. <b>New in 2.13.0:</b> laptop sidebar, 8 navigation styles, 13 fonts, patterns, card styles and the Harbor theme is back.</p></div>`;
  x += `<div class="tp-jump" role="navigation" aria-label="Theme sections">${TP_SECS.map(s => { return `<button type="button" data-tpjump="${s[0]}">${esc(s[1])}</button>`; }).join('')}</div>`;
  // 4.15: 3D style switch
  if (T) {
    const on3 = T.appearance(st).ui3d === 'on';
    x += `<div class="card tp-sec" id="tp-3d"><div class="row between" style="gap:12px"><div class="grow"><h3 style="margin:0 0 4px">3D style</h3><div class="hint" style="margin:0">Raised cards, tiles and buttons with soft light and shadow. Only changes how things look, not your data. Off keeps the look you have now.</div></div>${sw3dHtml(on3)}</div></div>`;
  }
  // colour
  x += `<div class="card tp-sec" id="tp-colour"><h3>🎨 Colour theme kits <small>full looks: colours, fonts, buttons and menus</small></h3>${themesPickerHtml()}</div>`;
  x += `<div class="card tp-sec">${blockHtml('allthemes', 'All colour themes', `<div class="theme-grid" id="thAll">${THEMES.map(t => {
  const w = t[4];
  return `<button type="button" data-v="${t[0]}" class="theme-opt${(cur === t[0] ? ' on' : '')}"><span class="th-prev" style="background:${w[0]}"><i style="background:linear-gradient(135deg,${w[1]},${w[2]})"></i></span><span>${esc(t[1])}</span></button>`;
}).join('')}</div>`, THEMES.length + ' colour themes, just the colours')}<div class="hint">“Classic” follows your phone’s light or dark appearance.</div></div>`;
  // grid / layout
  x += `<div class="card tp-sec" id="tp-layout"><h3>▦ Grid / layout <small>how screens are arranged</small></h3><div class="layout-pick">${LAYOUTS.map(l => {
  return '<button type="button" data-tp="layout" data-v="' + l[0] + '" class="opt-card layout-opt' + (layoutName() === l[0] ? ' on' : '') + '" aria-pressed="' + (layoutName() === l[0]) + '"><span class="lo-prev lo-' + l[0] + '"><i></i><i></i><i></i><i></i></span><b>' + esc(l[1]) + '</b><small>' + esc(l[2]) + '</small></button>';
}).join('')}</div></div>`;
  // navigation
  const nav = menuLayout();
  x += `<div class="card tp-sec" id="tp-nav"><h3>☰ Navigation menu <small>phone and tablet</small></h3><div class="nav-layout-pick">${MENU_LAYOUTS.map(l => {
  return '<button type="button" data-tp="menuLayout" data-v="' + l[0] + '" class="opt-card nav-layout-opt' + (nav === l[0] ? ' on' : '') + '" aria-pressed="' + (nav === l[0]) + '"><span class="nav-layout-preview nav-prev-' + l[0] + '"><i></i><i></i><i></i></span><b>' + esc(l[1]) + '</b><small>' + esc(l[2]) + '</small></button>';
}).join('')}</div>${menuColorPickerHtml()}${menuIconColorPickerHtml()}`;
  if (T) {
    const sb = T.appearance(st).sidebar;
    const tone = st.sideTone || '';
    x += `<div class="section-title">Laptop / desktop sidebar</div><div class="tp-row">${T.SIDEBARS.map(o => {
  return tpOpt('sidebar', o[0], sb, `<span class="tp-side${(o[0] === 'rail' ? ' rail' : '')}"><i></i></span><b>${esc(o[1])}</b><small>${esc(o[2])}</small>`);
}).join('')}</div><div class="section-title">Side menu colour</div><div class="tp-row">${T.SIDE_TONES.map(o => {
  return tpOpt('sideTone', o[0], tone, `<span class="tp-side${(o[0] ? ` t-${o[0]}` : '')}"><i></i></span><b>${esc(o[1])}</b>`);
}).join('')}</div><div class="hint">On a laptop or desktop (wide window) the menu is always a full-height left sidebar; the styles above are for phones and tablets.</div>`;
  }
  x += '</div>';
  if (T) {
    x += '<div class="card tp-sec" id="tp-font"><h3>Aa Font <small>' + (T.FONTS.length - 1) + ' fonts, all work offline</small></h3><div class="tp-grid">' + T.FONTS.map(f => {
      const ff = f[3] ? ` style="font-family:${esc(f[3])}"` : '';
      return tpOpt('font', f[0], st.font || '', `<span class="tp-aa"${ff}>Aa</span><span class="tp-num"${ff}>₹1,23,456.78</span>${(/Devanagari/.test(f[3] || '') ? `<span class="tp-num" lang="hi"${ff}>दुगड़ परिवार</span>` : '')}<b${ff}>${esc(f[1])}</b><small>${esc(f[2])}</small>`, 'tp-font');
    }).join('') + '</div><div class="section-title">Carved title' + newDot('carved') + '</div><div class="tp-row">' + T.CARVED.map(o => {
      return tpOpt('carved', o[0], st.carved || '', `<b>${esc(o[1])}</b><small>${esc(o[2])}</small>`);
    }).join('') + '</div></div>';
    x += `<div class="card tp-sec" id="tp-pattern"><h3>░ Background pattern</h3><div class="tp-grid">${T.PATTERNS.map(o => {
  return tpOpt('pattern', o[0], st.pattern || '', `<span class="tp-pv tp-pat-${o[0]}"></span><b>${esc(o[1])}</b><small>${esc(o[2])}</small>`);
}).join('')}</div></div>`;
    x += `<div class="card tp-sec" id="tp-style"><h3>◧ Card style</h3><div class="tp-grid">${T.STYLES.map(o => {
  return tpOpt('cardStyle', o[0], st.cardStyle || '', `<span class="tp-pv tp-sty-${o[0]}"><i class="tp-card"></i></span><b>${esc(o[1])}</b><small>${esc(o[2])}</small>`);
}).join('')}</div><div class="section-title">Corners</div><div class="tp-row">${T.CORNERS.map(o => {
  return tpOpt('corners', o[0], st.corners || '', `<span class="tp-pv tp-cor-${o[0]}"><i class="tp-card"></i></span><b>${esc(o[1])}</b>`);
}).join('')}</div>`;
    const ds = st.dataStyle === 'column' ? 'column' : 'heat';
    x += `<div class="section-title">Data style (whole app)</div><div class="style-pick"><button type="button" data-tp="dataStyle" data-v="heat" class="opt-card ds-opt${(ds === 'heat' ? ' on' : '')}"><span class="ds-prev ds-heat"><i></i><i></i><i></i><i></i><i></i></span><b>🔥 Heat</b><small>Heatmap tiles and cells coloured by % change</small></button><button type="button" data-tp="dataStyle" data-v="column" class="opt-card ds-opt${(ds === 'column' ? ' on' : '')}"><span class="ds-prev ds-col"><i></i><i></i><i></i><i></i><i></i></span><b>📊 Column</b><small>Column / bar charts and plain columnar tables</small></button></div></div>`;
  }
  return `<div class="themes-page">${x}</div>`;
}
// mark the chosen option inside one group without rebuilding the page
function tpMark(root, key, v) {
  $$(`[data-tp="${key}"]`, root).forEach(b => { const on = b.getAttribute('data-v') === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
}
function setThemeChoice(v, root) {
  S.settings.theme = v; saveUi(); applyTheme(); markSeen(`th-${v}`);
  if (root) {
    $$('#thAll [data-v]', root).forEach(b => { b.classList.toggle('on', b.getAttribute('data-v') === v); });
    $$('[data-thk]', root).forEach(b => { const on = b.getAttribute('data-thk') === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); const t = $('b', b); if (t) t.textContent = t.textContent.replace(/ ✓$/, '') + (on ? ' ✓' : ''); });
    const ti = themeInfo(v);
    const now = $('#tpNow', root);
    if (now) now.textContent = v === 'auto' ? 'Default' : ti[1];
    const swEl = $('.th-sw', root);if (swEl) swEl.style.background = `linear-gradient(135deg,${ti[4][1]},${ti[4][2]})`;
  }
  toast((v === 'auto' ? 'Default' : themeInfo(v)[1]) + ' theme');
}
function bindThemesPicker(root) {
  $$('[data-thk]', root).forEach(b => { b.onclick = () => { setThemeChoice(b.getAttribute('data-thk'), root); }; });
}
function menuColorPickerHtml() {
  const cur = menuColorMode();
  const color = menuCustomColor();
  return `<div class="section-title">Menu colour</div><div class="tp-row">${tpOpt('menuColor', 'default', cur, '<span class="tp-side"><i></i></span><b>Default</b><small>Follow the selected theme</small>')}${tpOpt('menuColor', 'light', cur, '<span class="tp-side t-light"><i></i></span><b>Light</b><small>Light menus and navigation</small>')}${tpOpt('menuColor', 'dark', cur, '<span class="tp-side t-dark"><i></i></span><b>Dark</b><small>Menus, sidebar and tab bar only</small>')}<label class="tp-opt tp-color-custom${(cur === 'custom' ? ' on' : '')}"><span class="tp-side"><i style="background:${color}"></i></span><b>Custom</b><small>Choose any menu colour</small><input id="tpMenuCustomColor" type="color" value="${color}" aria-label="Choose a custom menu colour"></label></div>`;
}
function menuIconColorPickerHtml() {
  const cur = menuIconColorMode();
  return `<div class="section-title">Menu icon colour</div><div class="tp-row">${tpOpt('menuIconColor', 'default', cur, '<span class="tp-icon-preview"><i>⌂</i><i>↗</i><i>⚙</i></span><b>As-is</b><small>Keep current icon styling</small>')}${tpOpt('menuIconColor', 'theme', cur, '<span class="tp-icon-preview theme-icons"><i>⌂</i><i>↗</i><i>⚙</i></span><b>Theme-based</b><small>Use the selected theme colour</small>')}${tpOpt('menuIconColor', 'colorful', cur, '<span class="tp-icon-preview colorful-icons"><i>⌂</i><i>↗</i><i>⚙</i></span><b>Coloured</b><small>Give menu icons distinct colours</small>')}</div>`;
}
function renderThemesTab(el) {
  el.innerHTML = themesPageHtml();
  bindThemesPicker(el);
  $$('#thAll [data-v]', el).forEach(b => { b.onclick = () => { setThemeChoice(b.getAttribute('data-v'), el); }; });
  $$('[data-tpjump]', el).forEach(b => { b.onclick = () => { const t = $(`#tp-${b.getAttribute('data-tpjump')}`, el); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
  $$('[data-tp]', el).forEach(b => {
    b.onclick = () => {
      const k = b.getAttribute('data-tp');
      const v = b.getAttribute('data-v');
      S.settings[k] = v;saveUi();tpMark(el, k, v);
      if (k === 'carved') markSeen('carved');
      if (k === 'layout') { applyLayout(); toast(layoutInfo(v)[1] + ' layout'); }
      else if (k === 'menuLayout') { applyMenuLayout(); toast(menuLayoutInfo(v)[1] + ' navigation'); }
      else if (k === 'menuColor') {
        const customOption = $('.tp-color-custom', el); if (customOption) customOption.classList.toggle('on', v === 'custom');
        applyTheme(); writeUiHint(); toast(v === 'default' ? 'Menu colour follows theme' : v.charAt(0).toUpperCase() + v.slice(1) + ' menu colour');
      }
      else if (k === 'menuIconColor') { applyTheme(); writeUiHint(); toast(v === 'default' ? 'Menu icons keep their current styling' : v === 'theme' ? 'Menu icons use the theme colour' : 'Menu icons use distinct colours'); }
      else if (k === 'dataStyle') { styleOverride = {}; applyDataStyle(); toast((v === 'column' ? 'Column' : 'Heat') + ' style everywhere'); }
      else { applyAppearance(); writeUiHint(); if (k === 'sidebar') setTimeout(measureBottomNav, 60); }
    };
  });
  const sw3 = $('#sw3d', el);
  if (sw3) sw3.onclick = () => {
    const on = !sw3.classList.contains('on');
    if (on) S.settings.ui3d = 'on'; else delete S.settings.ui3d;
    saveUi(); applyAppearance(); writeUiHint();
    sw3.classList.toggle('on', on); sw3.setAttribute('aria-checked', String(on)); $('.sw3d-lbl', sw3).textContent = on ? 'ON' : 'OFF';
    toast(on ? '3D style on' : '3D style off');
  };
  const menuColorInput = $('#tpMenuCustomColor', el);
  if (menuColorInput) menuColorInput.onclick = () => {
    S.settings.menuColor = 'custom'; S.settings.menuCustomColor = menuColorInput.value;
    saveUi(); applyTheme(); writeUiHint(); tpMark(el, 'menuColor', 'custom');
    const customOption = $('.tp-color-custom', el); if (customOption) customOption.classList.add('on');
  };
  if (menuColorInput) menuColorInput.oninput = () => {
    S.settings.menuColor = 'custom'; S.settings.menuCustomColor = menuColorInput.value;
    saveUi(); applyTheme(); writeUiHint(); tpMark(el, 'menuColor', 'custom');
    const customOption = $('.tp-color-custom', el); if (customOption) customOption.classList.add('on');
    const preview = $('.tp-color-custom .tp-side i', el); if (preview) preview.style.background = menuColorInput.value;
  };
  $('#tpReset', el).onclick = () => {
    ['font', 'pattern', 'cardStyle', 'corners', 'sideTone', 'carved'].forEach(k => { delete S.settings[k]; });
    saveUi(); applyAppearance(); writeUiHint(); renderThemesTab(el); toast('Font, pattern and card style follow the theme again');
  };
}
