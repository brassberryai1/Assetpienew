# Dugar MarketView (web app) v6.30

**Dugar MarketView** · Dugar Family

Family portfolio tracker (stocks, MFs, FDs, PPF/EPF/NPS…). Static PWA: all data stays in the browser on the device; optional account (2.9.0) keeps an encrypted copy in the user's own Google Drive (no server).

## Project documents
[PRD](docs/PRD.md) · [Design](docs/DESIGN.md) · [Architecture](docs/ARCHITECTURE.md) · [Data](docs/DATA.md) · [APIs](docs/API.md) · [Plan](docs/PLAN.md) · [Setup](docs/SETUP.md) · [Features](docs/FEATURES.md) · [Security](docs/SECURITY.md) · [Integrations](docs/INTEGRATIONS.md) · [Testing](docs/TESTING.md) · [Debugging](docs/DEBUGGING.md)

## New in 6.30
- **Screener screen** (`js/app/screener.js`, `Upstox.fundamentals()` in `js/app/upstox.js`, menu entry under Market): his two screener.in formulas (14 and 19 conditions) plus one of ours ("MarketView pick", ranked), run over his own holdings from the free Upstox company fundamentals suite (income statement yearly and quarterly, balance sheet, cash flow, key ratios, share holdings) with the same Analytics Token. Three states per condition - `pass`, `fail`, `na` - and `na` is a dash that never counts as a pass and is never hidden, with the reason in words. `approx` marks the two conditions that use our own arithmetic (market cap from net profit / EPS, debt/equity from all liabilities) so they are never shown as screener.in's number. The header line `scrCoverageLine()` is derived from the condition table, not typed: 22 of 33 checks ran, 4 approximate, 7 not available. Nothing is scraped and no paid feed is used.
- **Navigate sheet group rows are switches, not doors** (`navSheetHtml()` / `openNavSheet()` / `menuSubsApply()` in `js/app/nav.js`, his 9:31am screenshot): a row with screens under it only opens and closes them, and the group's own screen is the first tile inside it (`SELF_TILE` for all four groups). One tap, one action; an explicit close now also wins over "the current screen is inside this group".
- **Movers strip** (`js/app/movers.js`, `mvTapeRecord()` called from `gotPrice()`, strip above `indicesCard()` in `js/app/home.js`): the biggest move among his holdings over the last 5 minutes, or 10 with a tap, with the from-price, the to-price and the percentage. The tape is the app's own collected prices in `localStorage` (`mv_px_tape_v1`, 75 minutes, 240 points per stock, written at most every 30 s). A window with no point near its start shows nothing for that stock and says so in words; it is never filled with zero.
- Tests: `tests/mv630.test.js`.

## New in 6.29
- **The round pull tab is a breathing star** (`css/app.css` `.sp-tab` + `spBreathe`, `spPulseOn()` / `body.sp-pulse` / the `sp-scrolling` fade in `js/app/nav.js`): drawn with `clip-path`, no emoji and no round background, so the size can animate smoothly on every phone. Stops breathing while the panel is open, sits still under `prefers-reduced-motion`, fades while scrolling. Settings > Side panel gets a **Breathing star** switch; **Show side panel** off removes it entirely. The edge-swipe gesture on the tab is gone, so a swipe near the star belongs to the page.
- Tests: `tests/mv629.test.js`.

## New in 6.28
- **The indices come from Upstox** (`UPX_IDX` + `upxIndexSync()` in `js/app/prices.js`, `Market.setQuote` and the `store()` guard in `js/market.js`, the merge in `loadIndices()` and the source line in `indicesInner()` in `js/app/home.js`): NSE indices through `NSE_INDEX|...` and SENSEX through `BSE_INDEX|SENSEX`, every key taken from Upstox's published instrument master. The Home strip, the ticker and the hero cube read one price per index. A tile older than the chosen interval is marked `idx-old`; an index with no Upstox key keeps Yahoo and is named in the line under the strip.
- Tests: `tests/mv628.test.js`.

## New in 6.27
- **Upcoming events rows open in place** (`eventHtml()` / `eventExtra()` / `eventCompany()` in `js/app/home.js`, his 8:48am message): same state map and same delegated handler as the Insights rows (`INS_OPEN`, keys namespaced `ev:`), panel built only from fields the feed carries (company from his own holding, event type, full date, record date, dividend per share, the full `text`, and which NSE feed it came from). A row with nothing beyond its own line renders flat with no chevron and no handler, so nothing opens onto a repeat of itself. Past events still leave the list (`upcomingEvents()` unchanged).
- Tests: `tests/mv627.test.js`.

## New in 6.26
- **The refresh intervals are his four: 1, 3, 5 and 30 minutes** (`RF_CHOICES` / `refreshMinutes()` in `js/app.js`, his instruction of 10 Dec 8:19am). Default is 1 minute during market hours; any stored value that is not one of the four (the old `normal`/`fast`/`fastest`) reads as 1 minute. `quoteTtl()` = the chosen interval in market hours, 15 min when closed, and the installed app keeps its own 60 s, which is now the web default too, so phone and laptop match. A closed market never polls: the automatic tick in `js/app/boot.js` only runs while the exchange is open. The tick runs every 15 s (was 30 s) and each fetch is still gated on the chosen interval. The 1-day chart keeps its own 60 s cache (`webTtl`) whatever the setting.
- **Every price states its own age, and the Old line follows his interval** (`priceStamp()` / `pxAge()` / `pxOldMs()` / `pxSlow()` in `js/app/prices.js`): `Upstox · 8:11 AM · 5 min old` in both languages; past the chosen interval the stamp is prefixed `Old price ·` in the warning colour (`.px-stamp.old`), and at 5/30 minutes the age is set in the heavy weight (`.px-stamp.slow`) so a slow choice cannot read as live.
- **Insights rows open in place** (`insights()` in `js/analytics.js` now returns `key` + `rows` per insight, `insightHtml()` / `insWire()` / `INS_OPEN` / `INS_CAP` in `js/app/home.js`): each row's count is built from the same array the list renders, ordered worst-first for the down rows and biggest-first for the value rows, eight rows then "See all N" with the rest scrolling inside the card, the summary line unchanged while closed, and the open state kept per row for the session.
- **Every price states its own age** (`priceStamp()` and `pxAge()` in `js/app/prices.js`): the stamp under a price is now `Upstox · 3:41 PM · 4 min old`, in both languages, and a price older than `PX_OLD_MS` (60 s) while the market is open is prefixed `Old price ·` in the warning colour (`.px-stamp.old`). Shown on the holding row, the holdings table LTP column and the stock detail. A previous-day price still keeps its own date instead of passing for today's.
- **The footer says the same thing** (`priceFresh()` in `js/app/shell.js`): `ageText()` delegates to `pxAge()`, so the row and the card cannot disagree, and the card warns when the newest price is older than a minute during market hours (tap to refresh).
- **Live feed test** (`feedTest()` in `js/app/upstox.js`, button in `js/app/settings.js`): one websocket to Upstox's market data feed with the stored token, one stock subscribed, first binary frame is the proof. No Protobuf decoding. Reports connected and receiving / connected but silent (12 s, noting a closed market) / refused, with the close code. Nothing stored, socket closed before the reply, all text through `redact()`.
- Tests: `tests/mv626.test.js`.

## New in 6.25
- **Scroll position is kept, everywhere.** Rajiv (10 Dec, 7:54am): coming back from a page jumped to the top.
- Cause 1: the sheet lock was `body.has-sheet { overflow: hidden }`. In Chrome that removes the document scroll box, so the page jumped to 0 the moment a sheet opened. It is now `position: fixed` with `--sheet-lock-top: -Ypx` set by `syncBodyLock()` in `js/app/sheets.js`, and the position is put back (with a reflow first) when the last sheet closes.
- Cause 2: `renderContent()` scrolled to 0 whenever it was not asked to keep the scroll, and the app re-renders on refresh, on return and on tab switch. `js/app/shell.js` now has one mechanism: `scrollViewKey()` (tab + the section inside it + the family scope), `scrollMem`, `boxMem` for the lists that scroll inside their own box (`.cbox-in`, keyed by `data-cbox`), `scrollRestoreTo()` which re-applies the position as the page grows (ResizeObserver plus timed retries, up to ~3.6 s, 9 s for a reload) and stops the moment the user scrolls, and `scrollPersist()` into sessionStorage with `history.scrollRestoration = 'manual'` so a reload comes back to the same place. The screen is always rebuilt from current data first, so the position is restored onto fresh rows.
- `js/app/boot.js` calls `scrollRestoreFromStorage()` before the first `setTab`.
- Tests: `tests/mv625.test.js`.

## New in 6.24
- **Five themes from his five reference pictures**, in the order he sent them: `rosecream` (light), `maroonglass` (dark), `bronzepaper` (light), `navyteal` (dark), `tangerine` (light) - `css/kits-6-24.css`, plus their entries in `THEME_KITS` (`js/app/themes.js`) and `THEMES` (`js/app/shell.js`). Each carries its own palette, card surface, shadow depth, radius, button and chip shapes, and its own chart ramp in `--pal` with `--donut` and `--ring-track`, so the donut, its ring track, the bars and the sparkline follow the theme (the donut reads `--pal` from CSS and sets `Charts.PALETTE` from it).
- **The New themes group holds exactly these five** (`NEW_THEMES` in `js/app/common.js`, his instruction of 10 Dec 7:37am). Everything else is under Older themes.
- **The picker is shorter** (`THEME_HIDDEN` in `js/app/common.js`): sixteen of the oldest flat colour-swap themes are unlisted - Mint, Midnight, Atom, Carbon Lime, Blossom, Cobalt Paper, Harbor, Sakura Pop, Nordic Frost, Monsoon Slate, Coral Teal, Sage Productive, Vision Cream, Terminal, Forest, Ledger Paper. Their CSS and their theme entries stay in the build, so bringing one back is deleting one id from that array; every glass, 3D, neumorphic, dial and 6.10 KPI theme is still listed; and the theme a phone is using is always shown even if it is on the hidden list, so no screen can change on install.
- **Picker previews from each theme's own colours** (`.thp-*` at the end of `css/kits-6-24.css`), two cards to a row on a phone.
- **Charts take the theme ramp everywhere**: `js/charts.js` used to export `Charts.PALETTE` as a snapshot of the default palette taken at load, so the sector donut, the legend dots, the member split and the top-holding bars stayed blue whatever the theme. `Charts.PALETTE` is now a getter over `--pal`, read at the moment a screen asks for it.
- Tests: `tests/mv624.test.js` (the five are listed and previewed in their own colours, `NEW_THEMES` is exactly the five, the sixteen hidden ones are out of the picker but still defined and still styled, the current theme is always listed, ramps differ per theme, version sync).

## New in 6.23
- **The pickers stop saying "downloaded"** (`js/app/cover.js`, `js/app/v5.js`): "Only the cover you choose is downloaded" was untrue and it read as if choosing a cover saves a file. Both sheets now say the choice is remembered on this phone and shown next time, and that nothing is saved to the gallery or the files, in English and in Hindi (`bi()`).
- **The Live ticker sheet says what the strip holds** (`js/market.js`): the strip carries the indices and commodities ticked in that sheet plus anything on the watch list; his holdings are not in it. The sheet now states that in one line, with the watch-list count, so the strip cannot read as if something is missing.
- **A row he does not care about can be hidden** (`showUpstoxMisses()` in `js/app/prices.js`, `S.pxHide`): each row in Settings › Upstox prices has a Hide button, hidden rows are remembered on the device, and one tap on "Show N hidden rows" brings them all back. No holding is ever deleted or changed by hiding.

## New in 6.22
- **One price state, so the card cannot contradict itself** (`priceSourceStatus()`, `clearUpstoxError()`, `tokSet()` in `js/app/upstox.js`): a failed Upstox attempt used to leave its message behind. The token door opens about a second after a refresh starts, so the first call ran without the key, recorded "The Upstox passcode has not been entered yet", and that line stayed on the card after the unlock had already succeeded. It is now cleared the moment the token reaches memory, cleared again at the start of every attempt, and no verdict is shown while a call is in flight.
- **The footer reports the age of the prices, not the refresh** (`priceNewest()`, `priceFresh()`, `fmtClock()`, `ageText()` in `js/app/shell.js`): "Prices: 317 Upstox · 36 Yahoo" used to be followed by the refresh time, which read as if those prices had arrived then. It now ends with "newest price 10:41 pm (12 min old)", and when the newest price is from an earlier day the card itself carries a line: "🕘 Prices are from 8 Dec, not today: newest price 8 Dec, 3:30 pm (1 d old) · tap to refresh" (`data-act="refreshnow"`).
- **The loading counter always ends with the refresh** (`quoteProgress`, `refreshAll()` in `js/app/prices.js`): it was only cleared on the happy path, so a failed or interrupted refresh left "Loading prices 0 / 62" on screen for good. It is now cleared on success, on failure and by a 75 s watchdog, and the line is not drawn from a counter older than two minutes.
- **"tap to retry" does something visible** (`retryUpstox()` in `js/app/prices.js`): it opens the token door if the token is locked, otherwise clears the line, says it is trying, forces the Upstox call (`upstoxDue(only, force)`, ttl 0) and then reports how many stocks it priced or the new reason.

## New in 6.21
- **Every unpriced holding is explained, and five of them now price.** The 63 identifiers Rajiv pasted were checked against the live NSE list (`EQUITY_L.csv`, 3 Dec 2026), the BSE list the app carries (bhavcopy, 3 Dec 2026), the Upstox instruments master (both segments, every instrument type) and Yahoo. 58 of the 63 get no price from any public source: 11 of them are on BSE's compulsory-delisting (dissemination board) list with their delisting dates (Arnav Corporation 13 Jul 2022, B. Nanji Enterprises 20 Jun 2023, Bellary Steels & Alloys 5 Mar 2018, Heatshrink Technologies 17 Aug 2016, IKF Technologies 20 Jun 2023, Kingfisher Airlines 11 May 2018, Kyra Landscapes 4 Jul 2018, Lumax Automotive Systems 11 May 2018, PAL Credit & Capital 23 Nov 2023, Silverton Spinners 4 Jul 2018, Synergy Cosmetics (Exim) 4 Jul 2018); the remaining 23 have no quote from NSE, BSE, the Upstox instrument master or Yahoo, and no listing I can find, so the app keeps saying there is no price and does not name a company it cannot prove. Their rows keep saying "no price today" with the identifier and reason, never an old number.
- **Renamed and short-name tickers resolve through the ISIN** (`js/app/symalias.js`, `aliasOf()` in `js/core.js`): a statement import can carry a symbol that today's lists no longer have. A short, hand-checked table maps the four live ones to their ISIN and Yahoo symbol, and both `listedInfo()` and `yahooSymbol()` consult it, so the Upstox key (`NSE_EQ|ISIN`) and the fallback ticker stay right: `WELSPUNIND` → Welspun Living (renamed, ISIN unchanged, `INE192B01031`), `UNIINF` → `UNIINFO` (`INE481Z01011`), `NIFTYAXIS` → Axis Nifty 50 ETF (`INF846K01W98`), `ICICISILVE` → ICICI Prudential Silver ETF (`INF109KC1Y56`). Nothing is matched on a name that merely looks similar; an identifier that is not in the table and not in the lists stays unresolved on purpose.
- **Upstox replies are matched however the scrip is named in them** (`picker()` in `js/app/upstox.js`): a quote used to be accepted only when `instrument_token` came back as the pipe form `NSE_EQ|INE182D01020`, so a scrip answered in the reply's own key form (`NSE_EQ:MARATHON`) was silently dropped and reported as having no price. Both forms and the symbol form are now matched, and a stock that a long reply left out is asked for once more on its own (a single `ltp` request) before the app says Upstox has no quote for it.
- **The unpriced list is kept on the device** (`S.pxMiss`, `logMiss()` / `upstoxMisses()` in `js/app/prices.js`): Settings › Upstox prices now shows each unpriced holding with its ISIN, name and reason, survives a reload, and its copy button produces `symbol | ISIN | name | reason` per line, so the same list can be produced again without another round trip through him.
- **Nothing in the app writes a picture into the phone's gallery** (`css/layout-dial.css`, `js/app/boot.js`): every picture in the app is decoration, so none of them takes a press any more (`pointer-events: none`, `-webkit-touch-callout: none`, `-webkit-user-drag: none` on `img`) and the `contextmenu` / `dragstart` of a picture or its `picture` wrapper is refused in the capture phase. A press held on the logo, the app icon, the opening cover or a background used to open the browser's own "Download image" menu, and that is the only way a copy of those files can reach the gallery: no code path in the app writes an image file at all (`cover.js` keeps a chosen photo in `localStorage` only; the cover and background pickers only set a key; nothing calls `canvas.toBlob`, `showSaveFilePicker` or an anchor with `download` for a picture). Every save or share the app does offer is a labelled button in both languages (`bi('…', '… सहेजें')`) in `downloads.js`, `profiles.js`, `scans.js`, `acctui.js`, `reminders.js`, `shell.js` and `settings.js`.
- Tests: `tests/mv621.test.js` (alias resolution by symbol and by ISIN, the two live alias ISINs, reply matching in all three key forms, the second-chance request, the durable miss log, the identifier in every reason, no picture takes a press, the only three places the app writes a file are labelled saves, every save control is bilingual, version sync).

### Also in 6.20
- **Right-edge handle fixed**: on a phone the side-panel pull tab was a 6 px hairline flush against the right edge (theme-kit CSS), which read as a card cut off by the screen. It is now a visible handle with a gap from the edge, fully inside the viewport, with the same 48 px touch target; the shortcut rail behind it is unchanged (`css/layout-dial.css`).
- **The ticker explains itself when the phone asks for reduced motion** (`js/market.js`, `css/themes2.css`): the marquee was silently frozen whenever `prefers-reduced-motion: reduce` matched (Android's "Remove animations" or Battery saver), which reads as a broken strip. It still respects that setting by default, but Settings > Live ticker now says why it is still and offers "Scroll the ticker even so" (`cfg.marqueeForce`, `html.mq-force` lifts the CSS override), and the strip stays draggable by hand either way.
- **Upstox asks on both segments** (`keysFor()` in `js/app/upstox.js`): a holding was queried only as `NSE_EQ|ISIN`, so a scrip that trades only on BSE (or whose NSE line is suspended) came back empty and was counted as "without a price". Every stock with an ISIN is now requested on `NSE_EQ` and `BSE_EQ` in the same call, whichever returns a quote wins, and `upstoxMisses()` (`js/app/prices.js`) keeps a reason per symbol: no ISIN and no match in the app's list, or "Upstox has no quote for this scrip on NSE or BSE". Settings › Upstox prices shows "🔎 Which N had no price, and why" with the list and a copy button.
- **The footer tells the truth about Upstox**: `priceMixText()` in `js/app/shell.js` counted every quote that was not NSE/BSE as Yahoo, so Upstox prices would have been reported as "N Yahoo" while the rows said Upstox. Upstox now has its own count. `priceSourceStatus()` in `js/app/prices.js` feeds two footer lines: "🔓 Upstox token locked: tap to open it" when a token is saved but not unlocked, and "⚠️ Upstox gave no prices: <reason> · tap to retry" when it ran and priced nothing (the reason passes through `Upstox.redact()`, so no token can appear there).

### Also in 6.19
- **Upstox price source** (`js/app/upstox.js`): the free, read-only Upstox **Analytics Token** (generated once at account.upstox.com/developer/apps, valid for a year) prices the whole portfolio in one request per refresh, with the public Yahoo route kept as the fallback. Upstox keys a quote by **ISIN** (`NSE_EQ|INE002A01018`), so a renamed or demerged stock keeps its price; the Yahoo symbol route breaks on both (TATAMOTORS.NS returns nothing since the demerger). The order lives in one place: `PRICE_SOURCE_ORDER` in `js/app/prices.js`, with Auto / Upstox only / Yahoo only in Settings › API keys & live data.
- **The token never leaves the device**: it is pasted into the app and encrypted with a passcode he sets (PBKDF2-SHA256, 310 000 rounds, random per-install salt, AES-GCM-256 with a fresh IV) into its **own storage key** `fp_upstox_lock_v1`, which holds only `{v, kdf, iter, salt, iv, ct}`. It is outside the settings blob and the backup object, so it is **not** part of the vault record, a backup, an export or a sync file; the passcode itself is never stored. It is sent only to `api.upstox.com` in an `Authorization` header (never in a URL), never logged, and every message passes through `Upstox.redact()`.
- **Honest price lines**: under each price the app shows the source and the time the price arrived, in the app's language (`अपडेट 3:29 pm` / `updated 3:29 pm`). A price from an earlier session is labelled `not today` with its own date, and a stock that got no price says `No price today` / `आज भाव नहीं आया` with the reason in its tooltip — an old number is never shown as today's, and a fallback source is always named.
- Tests: `tests/mv619.test.js` (source order in one place, ISIN keys, token never in a backup/log/URL, redaction, bilingual price line, version sync).

### Also in 6.18
- **Theme picker previews for the six 6.10 themes** (`css/kits-6-10.css`): Onyx Gold, Slate Navy, Dusk Sunset, Harbor Beige, Prism and Meadow Coral had no `.thp-*` preview rules, so in Settings › Theme their cards showed only the name and the description over an empty box. Each now draws the same mini mockup as every other theme (page colour, top bar, a card in its own KPI gradient, two text lines, an accent swatch). The other 59 themes were already drawing theirs; nothing else changed.
- Tests: `tests/mv618.test.js` fails if any theme in `THEME_KITS` has no preview rule (background on `.thp-m` and on its card), which is the check that was missing when 6.10 shipped six themes without previews.

## New in 6.17
- **No Roman-script Hindi (Hinglish) anywhere.** The one-line meaning under each scan (added in 6.13) was written in Hinglish; it is now written twice, in plain English (`Scans.HINTS_EN`) and in proper Hindi in Devanagari (`Scans.HINTS_HI`) in `js/scans.js`. `Scans.hint(id, lang)` returns the line for the chosen language.
- **Language / भाषा setting** (Settings › Behaviour, `S.settings.lang`, `appLang()` / `setAppLang()` in `js/app/common.js`): हिंदी (default, Devanagari) or English. The scan meaning line follows it; every other screen is already in English. Saved on the device with the other appearance choices (`saveUi`), never Roman-script Hindi in either language.
- **Devanagari font for the Hindi line** (`.scn-hint[lang="hi"]` in `css/app.css`): the bundled Noto Sans Devanagari / Mukta fonts, no italic, so the Hindi line reads the same offline on every phone.
- Tests: `tests/mv617.test.js` (both languages for every scan, Devanagari only in the Hindi lines, no Hinglish words left in the app's user-visible strings, settings wiring, version sync); `tests/scans.test.js` hint check updated.

## New in 6.16
- **Round index boxes** (css/layout-dial.css, Ice Squircle theme): the Sensex and Nifty 50 tiles under the Today card on Home are now round: a dark circle with a ring around it. The change stays green for a gain and red for a loss. Other themes are unchanged.

## New in 6.15
- **Explicit Reports tile** (`SELF_TILE` in `navSheetHtml`, js/app/nav.js): the Analytics group in the Navigate sheet now shows a first tile named "Reports" (with the Reports icon) that opens the Reports screen (52-week, movers, volume, ...). The group row itself still opens the same screen; the word "Reports" now appears literally in the simple menu.
- Tests: tests/navreach.test.js also checks the simple sheet names Reports explicitly.

## New in 6.14
- **Simple menu fix** (`navSheetHtml` in js/app/nav.js): in the Navigate sheet, a group row (My Portfolio, Market, Analytics) now opens its own screen, and the small chevron beside it opens or closes the screens under it, same split as the drawer. Before, the row only expanded, so Holdings, Market and Reports (52-week, movers, volume, ...) had no route from the sheet in simple mode.
- **Visible tap cue on breadth numbers** (`.scn-go` in css/app.css): Advances, Declines, 52-week highs / lows and the above-average bars show a › so it is clear they open their stock lists.
- **Top bar titles** (js/app/shell.js): the Breadth and Scans screens show "Market breadth" / "Scans" instead of falling back to the app name.
- Tests: new tests/navreach.test.js fails if any screen reachable in the full menu is unreachable in the simple menu (drawer, Navigate sheet) or loses its top bar title.

## New in 6.13
- **Meaning line under every scan** (`Scans.HINTS`, shown on the scan result screen): one plain line saying what the scan tells you. (Written in Hinglish in 6.13; 6.17 replaced it with proper Hindi in Devanagari and plain English.)
- **Green / red row tint by day move** (`scnTint` in js/app/scans.js): scan result and breadth stock rows take a soft gain / loss background scaled by the day % change, capped at 18% so text stays readable in every theme.
- **Tappable breadth numbers** (`Scans.breadthRows`, same rules as `breadth()`): Advances, Declines, 52-week highs / lows and the three above-average bars open their stock list with price, day %, tinted rows and CSV export, and back to breadth.
- **Phone back button** (js/app/sheets.js): back closes the open sheet or menu first, then steps back inside the screen (scan result > scan list, breadth list > breadth), then to the previous screen, then Home. On Home the first press shows "Press back again to exit"; only the second press asks to exit. One press never leaves the app.
- **Suggestions wording** (js/app/common.js): when a fresh bullish pattern shows inside a longer downtrend, a note explains the verdict looks at weeks to months while patterns look at days.
- **Null-close hardening** (`Scans.features`): a trailing placeholder bar whose close is still null (feed has not finalised it) is dropped, not shown as NaN.
- Tests: 4 new checks in tests/scans.test.js.

## New in 6.12
- **Grouped menu for older installs too** (one-time migration in js/app/nav.js): saved settings that still had the full flat menu move to the simple grouped menu, so the Navigate sheet and drawer show the 6.10 groups on every device. Settings > Behaviour > Simple menu can still switch back to the full menu afterwards.

## New in 6.11
- **Grouped Navigate sheet** (`navSheetHtml` in js/app/nav.js): the sheet from the red centre button now follows the simple menu groups. Home, My Portfolio, Market, Analytics, Alerts, Add data and Settings show as full-width rows; a group's screens (Stocks, Funds, Scans, ...) open in place as a 2-column tile grid, sharing the open/close state with the drawer menu. Full menu mode keeps the flat grid. Styles in css/app.css (`.nav-route-grouped`, `.nrg-subs`).

## New in 6.10
- **Six new looks** from Rajiv's reference screens (`css/kits-6-10.css`, registered in `THEMES` / `THEME_KITS` / `NEW_THEMES`): Onyx Gold, Slate Navy, Dusk Sunset, Harbor Beige, Prism and Meadow Coral. They replace Mocha, Gadget, Dracula, Sand, Violet night and Sunset (`THEME_REPLACED`): anyone on an old look gets its replacement automatically. Bottom pill navigation, KPI gradient cards with progress bars, no number wrapping in the stat rail. Gain green / loss red and the no-blur fallback are kept.
- **Grouped simple menu** (`MENU_SIMPLE` / `MENU_SUBS` in js/app/nav.js): Home, My Portfolio (stocks, funds, FDs, SGBs, bonds, family, profiles, documents), Market (breadth, scans, signals, fundamentals, news), Analytics (analysis, downloads), plus Alerts, Add data and Settings. Detail sits one tap inside each group.
- **Scans screen** (`js/scans.js`, `js/app/scans.js`, lazy group `scans`): 43 rule-based price, technical and volume scans in groups with counts, over your stocks or the Nifty 100, with per-scan result tables, a Lean column and CSV export. One pass computes per-stock features (SMAs, RSI, 52-week range, returns, volume ratio), then every scan reads them. Fundamental, F&O, delivery and score scans are not offered: no reliable free source.
- **Market Breadth screen** (same files): advances / declines, 52-week highs and lows, share of stocks above the 20 / 50 / 200-day average, a market mood gauge and a 30-session advance-decline line. It describes the chosen list, not the whole market.
- **Nifty gauge and goal ring on Home** (`mvnExtrasHtml` in js/app/home.js, shown for the six new themes via `.card.mvn`): a semicircle Nifty 50 dial from the last session quote (fails soft when no Nifty quote is available) and a ring for the first savings goal against family net worth.
- Tests: `tests/scans.test.js` (13 checks incl. a 500-stock speed pass); `tests/mv421.test.js` and `tests/themecolors.test.js` updated for the new menu and version.

## New in 4.29
- Lean is now safe: when a stock has no candle for the latest session, or no trend check, the Lean column says Watch (data old / no trend) with the last candle date, never Buy, Accumulate or Sell.
- Dividend calendar: which of your stocks go ex-dividend in the next 90 days, with the amount you should get (Home card and Settings).
- Portfolio health: warns when one stock is over 15% of everything you hold, one sector over 30% of your stocks, or one asset class over 70% (Home card and Settings).
- Target and stop-loss alerts: each alert is now a Target, a Stop-loss or a plain price alert, with quick fill buttons (+10%, +20%, -5%, -10%) from today's price; the alert message says which one was hit.
- Backup reminder: Home reminds you when no backup was saved for 30 days. Backup, restore, PIN and fingerprint lock are unchanged.
- Monthly report PDF to share: Downloads > Reports > Monthly report (net worth, asset mix, biggest holdings, spread warnings, dividends coming, no IDs).
- Opening cover picker (Settings > Look & feel): the original, five royal gold low-poly covers, or your own photo. Only the chosen cover is downloaded.
- Speed: below-the-fold Home cards render on demand, the most used screens load quietly in the background after start-up, new features load only when opened.
- Files: `js/health.js` (pure, tested), `js/app/plus.js`, `js/app/cover.js` (lazy groups `plus`, `cover` in js/app/lazy.js); `img/cover-royal-v1..v5(-wide).jpg/.webp` and `img/cover-thumb-*.webp`. Cover choice is stored on the device (`fp_cover`, `fp_cover_p`, `fp_cover_w`).

## New in 4.28
- **Sleeker edge panel** (styles appended to css/kits-4-21.css): the 4.27 panel slimmed down - 34px icons in a narrower glass strip (46px slots, tighter gaps and padding), smaller page cards, sparklines and dots, a thinner and quieter edge handle, and a more translucent, finer-blurred glass finish. Pages, swipe gestures, edit mode and settings are unchanged.

## New in 4.27
- **Buy / Sell leans on signal cards**: every signal table (chart patterns, candlesticks, RSI, trend & volume, one-day strategies) has a Lean column: Buy / Accumulate / Hold / Reduce / Sell / Avoid / Watch, from the signal's bias, whether you hold the stock and the trend check (`sigLean` in js/app/signals.js), with the reason under the badge. Rule of thumb, not investment advice.
- **Edge panel pages**: the side panel now has four swipeable pages (`.sp-page`, swipe or tap the dots): Shortcuts, Top 5 (biggest held stocks with a 40-day mini chart from the on-device candle store), Today (value, day and total P&L, best / worst stock) and Alerts (hit price alerts, newest pattern alerts). Slow slide animation, reduced-motion respected.

## New in 4.26
- **Edge panel** (Samsung Edge style): thin glowing handle (`.sp-tab`) on the right edge; tap or swipe left opens a slim glass strip of small round shortcut buttons (`.sp-rail`, 0.65 s glide, 70 ms stagger); swipe right, outside tap or Esc closes (0.5 s). On by default on first run with five shortcuts (`SP_DEFAULTS` in js/app/nav.js); a later Off is kept. Styles at the end of css/kits-4-21.css.

## New in 4.25
- **Expand indicator**: arrows replaced by a glowing dot that opens into a ring (`.nav-chev`, `.cz-chev`, css/kits-4-21.css); reduced-motion respected.
- **Candles**: 12 more in `Signals.CANDLES` (harami, tweezer, inverted hammer / hanging man, marubozu, three inside, plus neutral doji and spinning top); hammer / hanging man and shooting star / inverted hammer split by the 5-session trend. **Weekly candles** (`Signals.weeklyCandles`, family `wkcandle`).
- **Trend & volume signals** (`Signals.indSignals`, family `ind`): golden / death cross, MACD cross, 20-day volume breakout, 52-week breakout.
- **Track record** (`Signals.candleHistory`, `tallyHistory`): what each candle did 5 sessions later over the stored daily bars; shown in the candle help and on the stock page.
- **Pattern alerts** (`checkPatternAlerts()` in `js/app/alerts.js`, `S.settings.patAlerts / patSeen / patLog`): new signals on held stocks after every Signals scan.
- **Stock page candle chart** (`fillCandleCard`, `candleSvg` in `js/app/detail.js`): 60 daily candles, 20 / 50-day lines, current pattern band, earlier patterns marked.
- **Export**: every report table gets CSV / Excel buttons (`addTableExports` in `js/app/shell.js`).

## New in 4.24
- **Compact / Detail view** (`S.settings.viewMode`, `applyViewMode()` in `js/app/nav.js`, called from `renderContent`): in Compact (default) cards taller than 240px whose first child is an h3 fold to their heading; tap to open (state in `czOpen`, kept across renders). View bar at the top of every screen: Compact / Detail, Open all / Fold all; also Settings > Behaviour > Compact view. Sub menus stay closed until the arrow is tapped.

## New in 4.23
- Simple menu **sub menus** (`MENU_SUBS`, `menuSubsApply()` in `js/app/nav.js`): no screen is hidden any more. Sub items sit under Shares, My money, Reports and Add data with an arrow to open / close (state in localStorage `mv_menu_open`; opens itself when you are on a sub screen). Full menu restores the original order.

## New in 4.22
- Simple menu adds **Charts & patterns** (`signals`) and **P/E & ratios** (`fundamentals`) to `MENU_SIMPLE`; 12 entries, both one tap from the menu.

## New in 4.21
- **Simple menu** (`S.settings.menuMode`, `MENU_SIMPLE` in `js/app/nav.js`): the drawer, navigate sheet and FAB menu show 10 plain-word destinations by default; "Simple menu" off in Settings > Behaviour restores the full menu.
- **Price alerts** (`js/app/alerts.js`, data in `S.alerts`): above / below targets per stock, checked in `checkPriceAlerts()` after every price refresh (`js/app/prices.js`) and when the app returns to the foreground; optional notifications like the FD reminders. Dashboard card (`priceAlertsCardHtml`) plus a full section on the Reminders / Alerts screen.
- **Evening summary** (`eveningSummaryCardHtml`): net worth, day move, top gainer / loser with Copy / WhatsApp share; `portfolioSnapshotText()` sends a compact holdings list to Instinct on WhatsApp so it can watch prices and news for the family.
- **News**: key-event flag (`NEWS_KEY`) and a "Results & dividends" filter chip on holdings news.
- **Tax view**: per family member capital-gains table (LT / ST unrealised split + estimated tax) in `js/app/analysis.js`.
- **Editorial themes** (`css/kits-4-21.css`): Editorial Ivory (light) and Editorial Ink (dark), serif display type; registered in THEMES / THEME_KITS / NEW_THEMES.

## New in 4.20
- Settings › Behaviour › **Refresh speed** (web): Normal 5 min, Fast 1 min, Fastest 30 s during market hours (`S.settings.refreshSpeed`, read by `quoteTtl` in `js/app.js`; the auto-refresh tick in `js/app/boot.js` is now 30 s). Relay default `ALLOWED_ORIGINS` now includes `https://brassberryai1.github.io`.

## New in 4.19
- Start screen: minimum time 3.2 s (was 7 s), safety auto-hide 3.6 s, "Tap to skip" appears after 0.8 s (`hideSplash` in `js/app/shell.js`, `.splash*` in `css/app.css`).
- Commodities: `cxStale()` in `js/market.js` marks gold / silver / pepper whose last refresh failed with "⚠ Old · time" (`.lq-stale`); the error line now says the last saved prices are shown.
- Live bar on phones (max-width 520px): larger chips and less edge fade (`css/themes2.css`).
- The leftover FACTOR 68 image, CSS and precache entry were already removed in 4.14; only release notes mention them.

## New in 4.18
- Soft Glass themes (Frost, Rose, Jade; light and dark) are in `THEME_KITS` and `NEW_THEMES`, so they show under Settings › Theme › ✨ New themes with a "new" dot (`th-<id>`) and a picker preview (`.thp-<id>` in `css/softglass.css`).
- Contrast: per-theme `--muted` / `--accent`, and `--gain` / `--loss` set per light / dark base, so text, accent and gain / loss meet the rules in `docs/DESIGN.md` on the glass cards. New `tests/softglass.test.js` checks this. No data or behaviour change.

## New in 4.17
- **Soft Glass 3D** colour themes (`softglass*` ids in `THEMES`, `css/softglass.css`): Frost, Rose and Jade, each light and dark. Frosted glass cards, tinted gradient stat tiles, glass pill buttons, raised sidebar, pill bars. `js/charts.js` gains a `--donut: glass` style and an optional `--pal` palette variable (other themes unchanged). No data or behaviour change.

## New in 4.16
- JavaScript modernised to ES6 inside functions: `var` is now `let` / `const`, plain callbacks are arrow functions, and string building uses template literals (`js/**`, `sw.js`, `relay/worker.js`; about 4,000 `var` converted). Top-level names that `js/app/*.js` share as globals stay `var` / `function` on purpose: classic scripts load one shared scope, so `let` at the top level would break duplicate stub names in `lazy.js` and `window.*` access. `lib/`, `tests/` and the inline scripts in `index.html` are unchanged. No behaviour, storage key or sync format change.

## New in 4.15
- **3D style** (Settings › Theme › 3D style): an ON/OFF switch (`#sw3d`, `S.settings.ui3d = 'on'`, class `html.ui3d`, saved in the UI hint like the other appearance options). Off by default. `css/ui3d.css` only adds shadows, a light sheen and pressed-in inputs over the active theme; added to `SHELL` in `sw.js`. `ThemeOpts.UI3D` validates the value.

## New in 4.14
- Pinch-zoom allowed (viewport no longer sets `maximum-scale=1`).
- The app name / subtitle and a few messages are escaped (`esc`) before going into HTML; `stripTags` uses `DOMParser`.
- Removed the leftover `FACTOR 68` splash image (`img/factor68.*`), its CSS and its precache entry.
- Leftover "Dugar Portfolio" names in comments and messages now say MarketView. Storage keys, file names and sync format ids are unchanged.

## New in 4.13
- App name saves on Save, on Enter, or when you leave the box. On Android the Save tap no longer gets lost when the keyboard closes. A Drive sync keeps your newer name.

## New in 4.12
- Check & fix records: SGBs with missing or wrong grams (1 unit = 1 g) or no issue price are listed.

## New in 4.11
- Importing a holdings summary that has no buy prices (closing value ÷ quantity) no longer overwrites the buy prices you saved: the sync updates quantity and today's price only.

## New in 4.10
- Check & fix records: a GOI row saved as a share (how Angel One lists a Sovereign Gold Bond) now moves to SGBs, not Bonds.

## New in 4.09
- Check & fix records now catches broker short codes for mutual funds saved as shares (Angel One: HDFCMIDCAPDGR, PPFASFLEXICAP, ICICILARGECAP...) and moves them to Mutual funds with a readable name and the AMFI code when found.
- GOI / G-Sec / SDL rows saved as shares are offered a move to Bonds.

## New in 4.08
- Start screen: FACTOR 68 stays fixed; the two lines under it follow Settings › App name (name and subtitle) and update right after Save.

## New in 4.06
- New: Check & fix records (Menu › 🛠️ Check & fix records, also under Family). It checks every record and lists each fix with a tick box: mutual funds or SGBs saved as shares move to their own section, missing NSE symbol / ISIN filled from the NSE list, missing AMFI scheme codes from the fund list, missing BSE codes looked up online, and rows with no buy price or no price source shown for a hand edit. Nothing changes until you tap Apply, only ticked fixes run, and Undo works afterwards.

## New in 4.05
- Sync import: an *unchanged* row that is an SGB / bond but was saved as a stock is moved with `C.toDebt` (4.04 only did this for updated rows).

## New in 4.04
- **Summary import fix** (`js/app/import.js`): `saveAll` fills missing MF scheme codes from `MFLIST.searchNow` + `MfCodes.pickScheme` (no wait for the online search; funds resolve first in `resolveAll`); a sync update whose file row is an SGB / bond moves an earlier plain stock row with `C.toDebt`.

## New in 4.03
- **Delete all data moved** to Settings › Privacy, backup & restore (Danger zone card at the bottom); `wipeAllData()` in `js/app/settings.js`, same two confirmations.

## New in 4.02
(Released on hellorajiv1008.github.io, which ran 2.9.0 before; this is brassberry2 4.01 plus the changes below.)
- **Holdings summaries split by class.** `parsePlainText` (`js/core.js`) now follows section titles and table headers (`summarySection`): *Units / NAV* → Mutual Funds, *Sovereign Gold Bond* / SGB names → SGBs (the year in “GOI SGB 2031” is kept in the name, not read as the quantity), *Fixed deposits* / *Principal / Maturity* → FDs (`summaryFdRow`, saved as FD holdings by `draftToHolding`), shares stay Stocks. Generic, not Angel-only. `js/mfcodes.js` expands `D-Gr` / `R-Gr` / `D-IDCW` and `PPFAS` so the scheme search picks the Direct Growth AMFI code. Import preview type list gains *FD*. Test: `tests/holdingsummary.test.js` with `tests/fixtures/holdings-summary-angel.txt` (account number removed): 28 stocks ₹7,86,436, 6 MFs ₹1,90,881, 1 SGB ₹13,184.
- **Seven new theme kits** in `css/kits-4-02.css`: Mint Neu (`mintneu`), Frost Glass (`frostglass`), Graphite Glow (`grglow`), Clay Icons (`clay`), Neon Ring (`neonring`), Lavender Dusk (`dusk`), Charcoal Gold (`chgold`). Pill buttons with hover / focus glow and pressed state, chips, toggles, tabs, cards and icon tiles restyled; listed first under *New themes*. Bundled fonts only; contrast and gain / loss tests extended.
- `tests/appsrc.js` (used by three theme tests but missing from the repo) added; `sw.js` also removes this site's old `fp-web-v2.9.0` cache.
- `docs/` project documents (not precached).

## New in 4.01
(Includes the unpublished 3.16 work; there was no 3.16 release.)
- **Eight theme kits from 3.16** in `css/kits-3-16.css`: Forest (`forest`), Vision Cream (`vcream`), Neu Teal (`neuteal`), Pearl Glow (`pearl`), Lilac Docs (`lilac`), Ocean Glass (`ocean`), Sage Productive (`sage`), Orix (`orix`). Light, soft shadows; bundled fonts only; gain green / loss red (checked by `tests/themecontrast.test.js`, `tests/themecolors.test.js`).
- **Carved title** (`S.settings.carved = 'on'`, `html.carved-title`), opt-in, off by default (`js/themeopts.js`, `tests/themeopts.test.js`).
- **Buy more / Sell** for stocks and MFs, **Close / sell early** for FDs. Pure logic in `js/core.js` (`buyMore`, `sellUnits`, `fdCloseEarly`, `avgCost`, `soldOut`), average-cost method. Trades are stored with the holding as `h.txns` (`{ t: 'buy'|'sell'|'close', qty, price, date, pnl, amount }`); a sell adds to `h.realizedPnl`; a full sell sets `h.soldOut` (date) and the holding leaves the totals but stays in the data (*Sold holdings* block, Reports › Realised). Old holdings without `txns` work unchanged. Tests: `tests/buysell.test.js`.
- **UI rules (see CLAUDE.md):** “new” dots (`NEW_IDS`, `newDot`, `markSeen`, seen ids in `localStorage` `fp_seen_new`), closed blocks (`blockHtml`), compact holdings boxes (`cboxHtml`), all in `js/app/common.js` (start-up).

## New in 3.15
- **Five new theme kits** (Settings › Theme › Colour theme kits, also in *All colour themes*), modelled on reference screens. Styles live in `css/kits-3-15.css` (loaded after `css/kits-2-18.css`); ids are registered in `THEMES` (`js/app/shell.js`, start-up) and `THEME_KITS` (`js/app/themes.js`, on demand).
  - **Wallet Night** (`wallet`, dark): slate-navy `#2b2f45` page with an orange `#ff5a1f` corner blob, darker raised cards with stacked-card offsets, uppercase letter-spaced Montserrat headings with an orange underline, orange round + button, white-ring hero accent.
  - **Coral Teal** (`coral`, light): coral `#ff7a5c` top bar flowing into a curved header band, white cards on a pale peach-grey page, teal `#00897b` hero / buttons / chips, amber `#f6b33c` and coral KPI tiles, underlined inputs, Roboto.
  - **Lavender Soft** (`lavsoft`, light): neumorphic lavender `#e9e8f5` (light + shadow raised cards, inset inputs and segmented controls), purple `#6c2bd9` hero / chips / buttons, coral-red `#ff4d5e` round actions, 28 px corners, Poppins.
  - **Graphite Neon** (`graphite`, dark): charcoal `#1c1e21` with soft raised panels, mint `#2ee6b0` and amber `#ff9a3c` glowing thin borders, rings and dots, Rajdhani.
  - **Midnight Gold** (`mgold`, dark): blue-black `#1a1d24` with a radial golden glow, an inline-SVG golden mountain ridge in the net-worth card, thin gold numerals, light Jost.
- **Fonts stay offline.** Rajdhani (500/600) and Jost (variable 300–600) Latin subsets are bundled in `css/fonts/` (SIL OFL, see `FONTS-LICENSE.txt`), precached by `sw.js` (`b2-web-v3.15`) and added to the font picker. No Google Fonts requests.
- Gain stays green and loss red in every new kit; the palettes pass `tests/themecontrast.test.js` (text, muted, accent, gain / loss contrast) and `tests/themecolors.test.js` (banner, cube, KPI, PDF header).

## New in 3.14
- **Top holdings show what you invested.** Each row in Home's *Top holdings by value* (All / Stocks / Mutual funds / FDs chips) now reads value over **Inv ₹… · share %**, e.g. `₹15.01 L` / `Inv ₹12.30 L · 4.6%`. Stocks use their combined cost across folders, funds are summed by scheme, FDs use the **principal**. Blurred under *Hide amounts* like the value.
- **Today's ₹ move per share / unit.** LTP minus the previous close (NAV minus the previous NAV for funds), e.g. previous close ₹1,002 → LTP ₹1,005 shows **+₹3.00**. Green / red; shown only when today's move is known (`dayKnown`: a current quote with a real previous close), otherwise **—**. Funds keep 4 decimals for moves under ₹1.
  - Home **sorted by % change** list (Column style): the right side is three stacked lines in *Today* mode: ₹ move per share / unit, % change, total ₹ change today for the holding. The left side is name / holding value / LTP (NAV). *Overall P&L %* mode keeps two lines (%, overall ₹ P&L).
  - Heatmap tiles (*Today*): large tiles show the ₹ move per share under the %.
  - Stocks and Mutual funds screens: on phones the *Today* figure is the same three stacked lines (per share, %, total ₹); the desktop table's *Today* column shows the per-share move above the % (the *Day P&L* column has the total). The combined view adds it before "% today".
- `Core` `mfMetrics` now returns `prevClose` (previous NAV). Helpers `unitMove`, `fmtUnitMove`, `unitMoveHtml`, `dayPctCell` live in `js/app/shell.js` (start-up). Tests: `tests/heatcols.test.js`.

## New in 3.13
- **Faster start.** The app opens with only what Home needs: startup JavaScript drops from about 3.1 MB (≈1 MB gzipped) to about 1.05 MB (≈0.36 MB gzipped). SheetJS (`lib/xlsx.full.min.js`), pdf.js (`lib/pdf.min.js`), `js/pdfdocs.js`, `js/signals.js`, `js/barstore.js`, `js/stockanalysis.js`, `js/mfrating.js`, `js/fdparse.js`, `js/fdocr.js`, `js/gsearch.js` and `js/commodities.js` are no longer in `index.html`; they load the first time a feature needs them. Saved prices show on Home at once and the first price refresh now starts right after the first render.
- **`js/app.js` is split by screen.** `js/app.js` keeps the core (version, storage, network, script loader). Start-up files, in `index.html` order: `js/app/lazy.js` (loader), `prices.js`, `shell.js`, `common.js`, `sheets.js`, `holdings.js`, `home.js`, `folders.js`, `lock.js`, `reminders.js`, `nav.js`, `account.js`, `mfcodes.js`, `boot.js` (last; runs `boot()`). On demand: `reports.js`, `news.js`, `signals.js`, `mfstars.js`, `detail.js`, `forms.js`, `fds.js`, `fdscan.js`, `debt.js`, `stocks.js`, `import.js`, `settings.js`, `themes.js`, `organise.js`, `family.js`, `profiles.js`, `analysis.js`, `fundamentals.js`, `acctui.js`, `downloads.js`.
- **How it works.** They are classic scripts (not ES modules): the old IIFE body is now top-level code, so functions and variables stay shared exactly as before. `js/app/lazy.js` lists each on-demand group (`LAZY`: its files and the groups it needs first) and `need(group)` loads it once. `render()` shows a short *Loading…* for a screen whose code is not in yet and draws it when it arrives. Calls into on-demand code from start-up code go through small stub functions at the end of `lazy.js`: a stub loads the group and calls the real function, which replaces the stub when its file runs. SheetJS (import, Excel export), pdf.js (PDF statements, FD scans) and Live market (`js/commodities.js` + `js/market.js`) are loaded with `need('xlsx')`, `need('pdfjs')` and `need('market')` right where they are used. `loadScript()` now injects each file once.
- **Adding code:** a function used by Home or at start-up belongs in a start-up file. A new on-demand function that start-up code calls needs a stub in `lazy.js` (or a `need()` before the call), and a new file goes into `LAZY`, `index.html` (start-up files only) and `SHELL` in `sw.js`.
- **Offline:** `sw.js` (`b2-web-v3.13`) precaches every split file and library, so on-demand screens also open offline. Tests that read the app source use `tests/appsrc.js` (all app files joined).

## New in 3.12
- Home's **sorted by % change** list (the heatmap card in Column style, Today / Overall P&L % and Stocks / All assets) now shows two lines per row: name, bar and % on the first; holding value · **LTP** and **today's gain in ₹** on the second. In *Overall P&L %* mode the ₹ figure is the overall P&L instead. Funds in *All assets* show their **NAV** in place of LTP.
- Today's ₹ gain uses the same day-change rules as the rest of the app (`dayKnown`: a current quote / NAV with a real previous close, not stale, plausible move); when the previous close is unknown the row shows **—**, not ₹0. The ₹ values and the holding value blur under *Hide amounts*; LTP / NAV stays visible like on the Stocks screen.
- On phones the list keeps extra space at the bottom so the last rows scroll clear of the floating **+** button. Rows from other column lists (family tiles, breadth) keep the one-line layout. Tests: `tests/heatcols.test.js`.

## New in 3.11
- The app is now called **MarketView** (top bar, menu, Home banner, start screen, sign-in and install screens, PDF headers and footers, page title, manifest `name` / `short_name`).
- *Settings › App name* has two fields, **App name** (default MarketView) and **Subtitle** (default Dugar Family), with Save and Reset to default. Values are kept in `S.settings.appName` / `S.settings.appSub` inside `fp_state_v1`, so they sync and back up with the other settings. `js/appname.js` (`AppName.get` / `toSettings`) trims them, caps them at 30 characters and falls back to the default when empty; only non-default values are stored.
- The start screen's golden letter-by-letter title now shows the name over the subtitle. It reads them from `fp_ui_hint` before the app loads, shrinks long text to fit and shortens the per-letter delay so any length finishes in time. PDFs get the values through `opts.appName` / `opts.appSub` (`PdfDocs.brandText`). Tests: `tests/appname.test.js`.

## New in 3.10
- Everything follows the colour theme you pick. The Home banner (`.mkt-hero`) now builds its background, title, family line, status, chart and underline from the theme (`--accent`, `--accent2`, `--card`, `--text`, `--gain`, `--loss`) instead of fixed navy and gold. Text stays readable in light, dark and High Contrast themes.
- Hero cards (`.hero`, including the person and folder summary cards, which no longer use the person colour as background), KPI tiles `.k1`–`.k4` and the SIP box use theme colours. Gain/loss green and red keep their meaning, and person colours stay on avatars and bars.
- PDFs: `PdfDocs.themeColors(accent, accent2)` turns the active theme's accents into the header band, table header, stripes, bars and footer colours. Light accents are darkened until white header text reaches 4.5:1, and it falls back to the classic blue/purple.
- Version jumps from 3.05 to 3.10. The update check compares each dot-separated part as a number (`verNewer`), so 3.10 counts as newer than 3.05 on installed phones (`tests/themecolors.test.js`).

## New in 3.03
- Optional market cube portfolio face in *Settings › Behaviour*. When a person is selected, it combines all their folders and shows the total value plus today's (or last session's) gain amount and percentage. A selected folder shows that account. Off by default; respects Hide amounts.

## New in 3.02
- Removed the permanent **NEW** badge from Downloads.
- The update screen identifies changes since the installed version and lists only newer releases.

## New in 3.01
- Signals › Chart patterns: 🕯️ Candlestick Patterns group (separate Bullish / Bearish tabs) with the playbook PDF rules: Hammer, Dragonfly doji, Bullish engulfing, Piercing line, Morning star, Three white soldiers; Shooting star, Gravestone doji, Bearish engulfing, Dark cloud cover, Evening star, Three black crows (`Signals.candleTest`, `Signals.CANDLES`).
- Context per candle: 20 / 50 EMA touch, anchored VWAP from the 52-week low / high, 20-day support / resistance, daily RSI zone, RSI divergence, weekly RSI; ⭐ confluence; help card with the weekly RSI regime (bull 40–80 / bear 20–60).
- 📶 RSI Signals group (Bullish / Bearish only, `Signals.rsiSignals`, `Signals.RSIS`): daily bullish / bearish RSI divergence; weekly 40–45 bull buy zone, ceiling break above 60, healthy 55–62 rising; weekly 53–62 bear ceiling turning down, breakdown below 38, oversold-trap warning (20–35 in a bear regime). Regime = last 20 weekly RSI values held ≥ 38 (bull) or ≤ 65 (bear).
- 🗓️ Weekly Bearish Screener (Bearish tab): weekly close < 50W EMA, weekly RSI 53–62, weekly high ≥ 0.99 × 20W or 50W EMA, + weekly bearish engulfing / shooting star / dark cloud cover. Weekly bars built from the 1-year daily data, so the 50-week EMA is seeded from the first 50 weeks.
- Candle hits are `soft`: they do not change the Suggestions verdict.
- Published at https://brassberryeight.github.io/ (relay default ALLOWED_ORIGINS now includes it).

## New in 2.21.0
- Chart patterns split Bullish / Bearish / Neutral tabs (shared with one-day strategies).

## New in 2.20.0

- New Signals page (📐, in the menu, the More sheet, search and the side panel): Chart patterns and One-day strategies moved out of Reports; old Reports links and side-panel pins open it.
- Faster scans: only the tab you pick is scanned (Nifty 100 no longer waits on every held stock), 4 chart batches at a time, results appear as each batch lands, and each stock's daily candles are kept on the device for the day, so a rescan the same day is almost instant. Nifty 100 tab: about 8 s instead of about 80 s on the public relay.
- Mutual fund star rating: every fund gets ½ to 5 stars against its SEBI category peers (same plan, Growth option) on 1y / 3y / 5y return, rolling 1-year return and worst fall, with a one-line reason. 'Switch?' at 1½ stars or less. No stars when peers cannot load.
- 💡 Suggestions (only when you press it): stock trend check (50 / 200-day averages, 52-week position, patterns) as Hold / Watch / Review, and better-rated funds in the same category for funds at 2 stars or less. Rule-based, not investment advice.
- How the stars are worked out: `js/mfrating.js` ranks the fund against up to 15 peers of its category (from `data/mf-cats.json`, built by `tools/build_mf_cats.py` from AMFI NAVAll) using mfapi.in NAVs of the last ~5 years; weights 1y 20%, 3y 35%, 5y 20%, median rolling 1-year 15%, 3-year max drawdown 10% (missing measures re-weighted). The percentile maps to stars in half steps (top decile 5, bottom decile ½). An IDCW holding is rated on its Growth option. Own funds re-rated daily, peer measures kept 3 days.

## New in 2.19.18
- Principal auto-derived from maturity amount + rate (form fills it; Core.fdValue returns principalDerived/principal; holdingRow uses it).

## New in 2.19.17
- FD renewal pair (.fd-pair, .fd-old, .fd-renew 10% darker) and renewal info line on the earlier FD.
- fdComplete(): OCR passes continue until rate, dates and money fields are found; solved rate snapped to 0.05.

## New in 2.19.16
- FD parse: maturity amount from the only currency (or paise) amount on Union Bank details sheets without the label; INR OCR slips normalised.

## New in 2.19.15
- FD OCR: extra binary (thr 80) pass for tinted tables; holder regex skips Branch/Nominee Name; `:` NAME ... Mobile No fallback.
- `data/stock-codes.csv`: merged NSE + BSE code list (Name, NSE symbol, .NS, BSE code, BSE symbol, .BO, ISIN).

## New in 2.19.14
- `listedByName` strips broker suffixes (-EQ, EQUITY, RE.1, RS 2/-, (FV), tries the cleaned text as a symbol, and accepts a shortest-name match only between exactly two candidates.

## New in 2.19.13
- `Core.listedByName`: broker short names / squashed symbols resolve to one listed company (unique prefix or clear shortest match). Form placeholders no longer show Reliance codes.

## New in 2.19.12
- `js/bsemap.js` (BSE bhavcopy 2026-12-03: code|ISIN|ticker|name). `Core.listedInfo`, `Core.localStockSearch`; `yahooSymbol` gives BSE TICKER.BO for ISINs not on NSE and for 6-digit codes (Yahoo has no CODE.BO). Load-time migration fills `isin` / `bseCode` and fixes ISIN / ticker / name symbols (not `symbolManual`). Stock form search is local-first.

## New in 2.19.11
- On load, a stock whose symbol is an ISIN (or a name like `TRENT-EQTY`) and whose ISIN is in `ISIN_NSE` gets `symbol` = NSE symbol, `exchange` = NSE; the ISIN is kept in `h.isin`. A symbol the user typed (`symbolManual`) is never changed.
- Stock form: NSE symbol (.NS), BSE code (.BO) and ISIN fields.

## New in 2.19.10
- **Built-in ISIN list:** `js/isinmap.js` (NSE EQUITY_L.csv, 2026-12-03) sets `window.ISIN_NSE`; `Core.yahooSymbol` maps an ISIN-only symbol to `<NSE symbol>.NS` with no network call. The online lookup (`resolveIsinTickers`) is now only the fallback.
- **Storage full:** `saveCache` drops saved charts and keeps 10 days of candles, then retries, so the latest prices still persist.

## New in 2.19.9
- **ISIN-only stocks get prices:** `resolveIsinTickers` (after each refresh) looks up the Yahoo ticker for every stock whose symbol is just an ISIN (NSE first, else BSE), keeps it in `S.isinSym`, and `Core.yahooSymbol` prices the holding through it (`Core.setIsinMap`). Holdings are not rewritten, so statement re-imports still match. Misses are retried after 24 h.

## New in 2.19.8
- **Today's change after the close:** `Core.quoteIsCurrent` now counts a stale quote (refresh failed) when it carries the latest session's closing price (quoted at or after 15:25 IST). A stale quote from mid-session still adds nothing.
- `fetchQuotesWeb` no longer marks a quote stale when NSE / BSE priced it in the last 30 minutes.

## New in 2.19.6
- **Charts show at once, then refresh.** The stock chart (`loadChart` in `stockDetailInto`) draws the last copy kept on the device (`CACHE.charts`, key `symbol|range`, newest 24 kept) and fetches fresh data behind it; a fresh copy (intraday: the quote refresh time, longer ranges: 6 h) is not fetched again. Fund NAV history and Stock Analysis keep the last result for the session and show it straight away.
- **"Data as of" + source badge** under stock and fund charts and in Stock Analysis: Yahoo, Cached or mfapi.in, with the time of the last data point in IST (`chartSrcLine`).
- **Loading and empty states:** `Charts.line(canvas, [], { loading: true })` draws "Loading chart…"; holdings Yahoo has no chart for (some SGBs, bonds, unlisted shares) and funds without a scheme show "No chart data" instead of an error.
- **No duplicate requests:** `fetchQuote` and `chartFetch` share one in-flight request per symbol (and per symbol + range).
- **Real day candles kept 60 days** (`CANDLE_DAYS`, was 8); a close-only quote keeps the open / high / low / volume already saved for that day.
- **brassberry2 keeps its own data:** no `mv:` key prefix (same saved data as 2.13.17), IndexedDB `dugar_portfolio_vault` / `dugar_portfolio_keys`, service-worker cache `b2-web-` (only its own old `fp-web-v2.13.17` cache is removed).
- Not included from the outside patch: direct NSE / BSE quote calls (the parsers they need didn't exist and nseindia.com blocks browser requests), and the broken `charts.js` rewrite.

## New in 2.19.5
- **Gold 3D cube on the Home banner** (`heroCubeHtml` / `heroBind` / `heroPaint` in `js/app.js`, styles `.mh-cubebox` / `.mh-cube` / `.mc-face` in `css/app.css`). The bottom gold ticker strip (`.mh-tick`) is removed. The right-hand box is a CSS 3D cube (`perspective`, `preserve-3d`, `rotateX` in 90° steps, `translateZ(±h/2)`) with four metallic-gold faces: Nifty 50, Sensex, gold ₹/10 g, silver ₹/kg, each with level and today's change / % (dark green / dark red on gold). It turns to the next face every 3.5 s (`HERO_CUBE_MS`, ever-increasing step so it always rolls forward), pauses on hover, touch (resumes 2.5 s after), keyboard focus and a hidden tab. Only the front face is focusable / tappable; tapping opens that quote (`Market.openQuote`, gold / silver open the commodity sheet). Data, refresh and backoff are unchanged from 2.19.3 (`heroTickQuote`, `heroKick`); faces update their text in place, no re-render. Reduced motion or High Contrast (`heroReduced()`): `.static` = no rotation, the four faces as a 2 × 2 grid, all tappable.
- **Gold app name** (`.mh-name` / `.mh-gold`): metallic gold gradient text with a white shine sweeping across the letters, and a gold underline (`.mh-name::after`) that draws in from the left and sweeps out to the right, looping gently. Replaces the 2.19.3 letter-by-letter reveal. Reduced motion → static gold with a full underline; High Contrast → solid yellow.
- **Collapsible folders in Holdings** (`foldTreeHtml` / `bindFoldTree` in `js/app.js`; pure logic in `js/foldtree.js` = `window.FoldTree`, loaded before `core.js`, precached; Node test `tests/foldtree.test.js`). New **📁 Folders** view (Holdings, Stocks and MFs screens), also used when sorting by Folder: main name › sub-folder groups sorted by value, each header a `<button aria-expanded aria-controls>` with a › chevron (rotates to point down), holdings count, value, P&L (%) and today's change. Collapsed by default; Expand all / Collapse all at the top. Desktop shows each folder's rows as the usual sortable table, phones the usual rows. Toggling only flips `hidden` (no re-render).
- **State:** `S.settings.foldOpen` = `{ "p:<personId>": 1, "f:<memberId>": 1 }`, open groups only (missing = collapsed). `Core.migrate` cleans it with `FoldTree.clean` (non-objects / bad keys dropped; idempotent, tested). Older saved states load unchanged.

## New in 2.19.4
- **Duplicate entries in Check accounts** (Menu › Check accounts; pure logic in `js/datacheck.js` = `window.DataCheck`, Node test `tests/datacheck.test.js`). `DataCheck.findDuplicates(S, { canon: Core.brokerCanon, ok: S.dupOk })` groups open holdings with the same main name + same broker (holding `source`, else the folder's broker) + same holding (stock / SGB / bond: ISIN or symbol, short positions apart; fund: AMFI scheme code or ISIN, name only without both; funds with two different folios stay separate; FDs and Other assets are not compared). Each group shows its entries (quantity / units, average cost / invested, value, buy date, folder) with **Merge** (`DataCheck.mergeHoldings`: quantities, units, invested and realised P&L added, weighted average cost, earliest buy date, the first-bought entry and its folder kept, missing ISIN / folio filled), **Keep both** (signature of the sorted ids saved in `S.dupOk`; a new copy later is flagged again) and **Delete this**. Every action asks first and goes through `doChange` (snapshot + Undo toast).
- **Delete name** (`deleteProfileFlow`, in a main name's ⋯ menu, a sub-folder's ⋯ menu and Check accounts): move its holdings to another name (picker; pre-selected to the fuller name for a stray name), keep them **not under a name** (sub-folders kept with `personId: ''` + `unassigned: true`, shown under "Sub-folders without a main name" / "Not under a name" until assigned), or delete them too; confirm + Undo. Check accounts flags single-word names that are a word of another, fuller name (`DataCheck.strayNames`, e.g. "Priya" vs "Priya Dugar"; HUFs skipped) with *Move under …* and *Delete name…*.
- **State:** `Core.migrate` keeps `unassigned` sub-folders without a main name (it no longer re-creates a person from the folder name for them; the flag is dropped once the folder is assigned) and normalises `S.dupOk` to a unique string list. Older saved states load unchanged; the migration is idempotent (tested).

## New in 2.19.3
- **Home hero = real Nifty 50 chart** (`heroBannerHtml` / `heroKick` / `heroPaint` in `js/app.js`, pure helpers in `js/herochart.js` = `window.HeroChart`, Node test `tests/herochart.test.js`). Yahoo `v8/finance/chart/^NSEI?range=5d&interval=5m` (and `^BSESN`) through the normal network layer (relay, network-only, never cached by `sw.js`); `HeroChart.parseSession` keeps only the latest IST session, so a closed market / holiday (`window.Holidays`) shows the last session. Previous close = last 5-min bar of the session before (Yahoo's 1-day `chartPreviousClose` for Indian indices can be two sessions old), then `meta.fulldayChange`. Drawn as an inline SVG (line + soft area + dashed previous close) under a dark scrim; `img/market-hero.svg` stays as the fallback until data arrives. Background refresh: 90 s while open, 15 min closed, backoff 30 s → 15 min on failure; only the hero's own nodes repaint (no screen re-render). Last data kept in `fp_cache_v1` as `CACHE.hero`.
- **Layout:** left = "Dugar MarketView" (letter-by-letter reveal + golden glint), "Dugar Family", market open / closed (holiday name, weekend) and date; right = Nifty level, change and % (green / red), "Live · hh:mm IST" or "Last session · Thu 3 Dec". Tap it for the Nifty quote sheet.
- **Gold ticker** (`.mh-tick`): Nifty 50, Sensex, gold ₹/10 g, silver ₹/kg (IBJA via `js/market.js`, COMEX × USD/INR ≈ fallback, '—' when nothing is available). CSS marquee loop (two copies, `translateX(-50%)`), paused on hover / touch / focus; static and wrapped with reduced motion or the High Contrast theme. `js/market.js` now fetches IBJA when the hero is on screen and fires `market:paint` after each paint.
- **Side panel 3D** (`css/app.css`, `spClose()` in `js/app.js`): perspective + spring `rotateY` / `translateZ` open and close, staggered tile entrance (only on the render that opens it), deeper layered shadow, hover / press lift. Desktop permanent rail, solid (reduced transparency) fallback and reduced motion unchanged.

## New in 2.19.2
- Today's profit / loss now shows at the top of every screen and report (Holdings, Stocks, MFs, Reports, Analysis and the rest), with the overall gain beside it. It follows the folder you've picked. Tap it to open the dashboard.

## New in 2.19.1
- Fix: Reports (and the dashboard) could freeze when NSE or Yahoo didn't answer. A failed load kept retrying and redrawing nonstop; now it waits 3 to 5 minutes, or until you tap Reload / Rescan.
- Faster: what you're waiting on (Analyze stock, a report you open, FII / DII) now jumps ahead of background price updates. Strategy and pattern scans use 6 months of data instead of a year.
- Daily candle check: scans and Analyze stock show whether today's candle has formed (before 9:15 am, live until 3:30 pm, formed after close, or not in the data yet). Stocks whose latest candle is missing are badged. Scans refresh every 30 min in market hours and retry every 20 min after close until the day's candle arrives. Real open-high-low candles from live quotes are kept for 8 days.

## New in 2.19.0
- Reports › FII / DII (NSE cash provisional + FII F&O open interest), One-day strategies (Cannon / Sword / Dagger and bearish setups), Chart patterns (triangle, H&S, flag, wedge, channel, multiple top/bottom, rounding). Scans held stocks, Nifty 100 or both (js/signals.js, tests/signals.test.js).

## New in 2.18.1
- Stocks list: Value, Today (middle) and Gain on the right; LTP and Avg cost on the left; Unrealised and Realised P&L on one line under each stock.

## New in 2.18.0
- **Privacy mode** (`applyPrivacy` in `js/app.js`, `body.amt-hide` in `css/kits-2-18.css`): the 👁 button in the top bar blurs every amount (`.kpi`, `.hero .big`, `td.num`, `.li-right`, ...; tag any new amount with `data-amt`). Press and hold an amount to peek. `settings.hideAmt` / `settings.hideAmtOpen` (start hidden on every launch). Not encryption: it only hides the screen from onlookers.
- **Three new theme kits** (`css/kits-2-18.css`): *Saffron Ivory* (warm ivory, saffron + maroon, Mukta), *Monsoon Slate* (flat dark blue-grey, teal + amber, DM Sans), *High Contrast* (black / white / yellow, 18 px type, 2 px outlines, 46 px tap targets, animations off). Registered in `THEMES` and `THEME_KITS`.
- **Contrast fixes + test** (`tests/themecontrast.test.js`): muted text in Nordic Frost, Sakura Pop, Soft indigo, Atom, Cobalt Paper, Sand and the Solar Flare accent were below WCAG AA; fixed. The test fails if any theme drops below 4.5:1 muted text / 7:1 text / 3:1 accent.
- **Exchange holidays** (`js/holidays.js`, `window.Holidays`, pure + Node test `tests/holidays.test.js`). `Core.isMarketOpen`, `Core.lastSessionKey` and `Core.prevWeekdayKey` now skip NSE / BSE weekday holidays, so Christmas, Diwali etc. show "Market closed / Last session" and are not polled. The built-in list is the official 2026 circular (NSE/FAOP/71777) plus 15 Jan 2026; **2027 is not published yet**, so add dates in Settings > Behaviour > Market holidays (`settings.extraHolidays`, validated `YYYY-MM-DD`) or extend `HOLIDAYS` when the circular is out. Muhurat / special Saturday sessions are not modelled.

## New in 2.16.0
- **Commodities in the live ticker** (`js/commodities.js`, `window.Commodities`, pure parsers with Node tests; loaded before `app.js` and precached in `sw.js`). Synthetic ticker symbols handled by `js/market.js` (never sent to Yahoo): `IN:GOLD`, `IN:SILVER`, `NCDEX:PEPPER:1..3` (contract slots, nearest first), `NCDEX:PEPPER:SPOT`. Last data kept in `localStorage` `fp_cx_v1` (new key, replaceable cache).
  - **Gold ₹/10 g, silver ₹/kg:** IBJA 999 rates from `https://ibjarates.com/` (hidden `HdnGold` / `HdnSilver` series give today and the previous day; `lblGold999_AM/PM` as fallback), refreshed every 30 min. If IBJA fails: `GC=F` / `SI=F` × `USDINR=X` ÷ 31.1035 g × 10 g / 1000 g, labelled *approx (intl × USD/INR)* (no import duty / GST, so lower than Indian rates). Existing USD `GC=F` / `SI=F` stay in *World & commodities*.
  - **NCDEX pepper:** `https://www.ncdex.com/market-watch/live_quotes` is server-rendered HTML with every active PEPPER contract (expiry, open, low / LTP / high, previous close, change, change %, ATP, spot, spot time, best buy / sell, OI); `Commodities.parseNcdexLive`. Refreshed every 2 min while NCDEX is open (Mon–Fri 10:00–17:00 IST, holidays not known), once after the close, then hourly. Spot also from `https://ncdex.com/spotprices/csv_data` (latest `PEPPER,Kochi` row) when the live page has none. `activeContracts` drops a contract at 17:00 IST on its expiry date, so slot 1 rolls to the next month by itself. Outside hours the chip shows the last price with its time (futures: last close; spot: NCDEX's spot time).
  - **Routes** (NCDEX / IBJA send no CORS header): the user's own relay (`relay/worker.js` `/proxy`, now allowing `ncdex.com`, `www.ncdex.com`, `ibjarates.com`, `www.ibjarates.com`) when an unlocked NSE / Breeze / BSE API key has a relay URL + token (`DP.relay()`); otherwise `net.js`: custom proxy, then r.jina.ai with `X-Return-Format: html`, then the new second public relay `relay2` (`https://api.allorigins.win/raw?url=`, 10 / min). `WebNet.get(url, { check })` moves to the next route when a reply does not parse. An already deployed relay must be redeployed with the new `worker.js` before it can proxy NCDEX / IBJA; until then the public routes are used.
  - **Live market screen:** *Commodities · India* card (`#lqCx`) with every active pepper month; tapping a commodity opens `openCx` (details, source, NCDEX hours, links).
- **Moving ticker (marquee):** `#liveBar .lb-run` is moved with `translate3d` from a `requestAnimationFrame` loop (`Market.mqStep`, px/s `SPEEDS` slow 28 / normal 50 / fast 90) and wraps at the width of one copy of the chips; enough `aria-hidden` copies are appended (`data-copy`) to fill the bar, so the loop is seamless. Price updates only change text, so the position never resets. Pauses on mouse hover, keyboard focus, touch and drag; dragging / horizontal wheel moves it by hand (a drag is not a tap); touch resumes 1.5 s after release, mouse when it leaves. `prefers-reduced-motion: reduce` or the switch off = the old static, swipeable bar.
- **Settings › Live ticker** (and the Live market screen): live bar, moving ticker, speed, and a show / hide switch for each new item. Stored in `fp_live_v1` as `cx: { goldInr, silverInr, pepperFut, pepperSpot }`, `marquee`, `speed`; older configs read as all on / Normal. Tests: `node tests/commodities.test.js`.

## New in 2.15.0
- **ISIN & BSE codes:** `fillCodes()` in `js/app.js` fills a missing / malformed `h.isin` and `h.bseCode` of every stock from BSE's `getQouteSearch` (one line = symbol, ISIN, code; `Core.parseBseSearchFull`, `Core.needsCodes`). Valid saved values are never overwritten. Runs quietly after a price refresh (max every 6 h) and from *Settings › ISIN & BSE codes*. Results cached in `CACHE.codes`.

## New in 2.14.9

- **Start screen lettering:** "FACTOR 68" is now its own image (`img/factor68.webp`, `.png` fallback, cut from the cover with transparency) over a lettering-free cover (`img/cover-bull-bear-2.webp` / `.jpg`, which replace `cover-bull-bear.*`). On phones it sits at 77.2% of the cover (was 80%), so there is more room above the title, which stays at 85.4%.
- **Full-screen desktop cover:** at `(min-width: 700px) and (min-aspect-ratio: 1/1)` (laptops, desktops, landscape tablets, wide phones held sideways) the picture switches to a 2400 × 1080 landscape cover (`img/cover-bull-bear-wide.webp` / `.jpg`; the leather background extended on both sides, bull & bear centred at 14–58% of the height) with `object-fit: cover`, so there is no letterboxed phone frame. FACTOR 68 (63.5%) and the title (75%) are centred and sized from the screen height. Portrait phones and portrait tablets keep the 2.14.8 layout apart from the raised lettering. All three `.webp` files are in the service-worker `SHELL`.

## New in 2.14.8

- **Holdings import by content:** the file's bytes decide how it is read (`Core.readImportBytes`): xlsx / xlsm / ods, binary Excel 97-2003 .xls, Excel HTML tables, and CSV / TSV / text in UTF-8 (BOM or not), UTF-16 LE / BE (BOM or null-byte check) or Windows-1252. ICICI Direct `Eqportfolio.xls` (a CSV) and exports with every line in quotes import fully. Header matching ignores case, spaces and punctuation (`Avg.Price `, `Realized Profit / Loss`, CMP, P&L); % change / day P&L columns are skipped. Table rows whose numbers agree (qty × avg = invested, or qty × LTP = value) are marked verified and stay ticked even when not found online (LTP 0 shares). `NETWEB` and similar symbols are no longer skipped as "Net" total rows. ICICI codes are translated with an ICICI Breeze key's Symbol map when the API-key vault is unlocked. The review sheet shows "read as …". Test: `tests/importformats.test.js` (also checks the user's sample files when they sit in `../../files/uploads` or `$IMPORT_SAMPLES`).
- **Cover title:** "Dugar Family Portfolio" sits a little lower (85.4% of the cover on phones, capped above the home-indicator inset; just under the lettering on desktop).

## New in 2.14.7

- **Statement import mapping:** purchase date, ISIN, BSE code, statement unrealised P&L and realised P&L are picked up from statement headers and can be reviewed during import. Realised P&L appears on the holding and in Reports › Realised P&L, separate from net worth.
- **Opening cover:** the title sits higher on phones, and the same cover image fills the desktop viewport.

## New in 2.14.6

- **SGBs and bonds as asset classes:** stored as `type: 'other'` with `subtype: 'sgb'` / `'bond'` (older app versions still show them as Other at `invested` / `currentValue`, which the forms keep in step) and the stock field names `qty`, `avgPrice`, `symbol`, `exchange`, `isin`, `lastPrice`, `manualPrice`. `Core.viewClass` returns `'sgb'` / `'bond'`, so they get their own row in the net worth split, allocation, Net worth & returns table, holdings chips, the Viewing filter and the PDF statements (family / person / all holdings, plus *Sovereign Gold Bonds* and *Bonds* statements when held). Screens: tabs `sgbs` and `bonds` (`renderDebt`), forms `openDebtForm`.
- **Show / hide:** the screens and menu entries show automatically when a holding exists (`Core.hasDebt`); otherwise Settings › *SGBs & bonds* › *Show SGBs* / *Show Bonds* (`settings.showSgb` / `showBond`). *Add SGB* / *Add bond* are always in the + menu and *Add investment*; Other › Gold is now plain gold.
- **SGB maths:** `Core.sgbInterest` — 2.5% a year (`h.rate`) on `issuePrice × qty`, paid every 6 months from `issueDate` up to `maturityDate` (default issue + 8 years); payouts before `buyDate` are not counted. `Core.sgbMetrics` values at the live quote of the SGB symbol (NSE series `GB` through the NSE / BSE path), else `manualPrice`, else statement / issue price; day change uses the same guarded `dayMove` as stocks. Yahoo Finance has no SGB data (`SGBFEB32IV.NS` returns "No data found"), so SGB / bond symbols get no one-by-one Yahoo retry.
- **Bond maths:** `Core.bondCoupon` counts coupon dates back from `maturityDate` (`couponFreq` yearly / half-yearly / quarterly / monthly / none) for accrued and next coupon; `Core.bondMetrics` values at live price (listed), else `manualPrice`, else `lastPrice`, else `faceValue`. A matured SGB / bond stays in net worth (a bond at face value) until `debtStatus: 'redeemed'` (`Core.holdingInactive`).
- **Detection:** `Core.debtKind(h)` (conservative: equity-share ISINs `IN[E9]….0[1-6]…`, ETFs / funds and "… Bonds Ltd" names are never debt). `C.migrate` runs `Core.reclassifyDebt` once (`settings.debt2146`, copy in `fp_state_v1_pre2146`, Undo toast; `debtFrom` / `debtKeep` make it reversible and never repeated); imports convert in `draftToHolding` and the snapshot diff matches saved SGBs / bonds to statement rows. Tests: `node tests/sgbbond.test.js`.

## New in 2.14.5

- **Day change guards:** `Core.dayMove(qty, price, prev, sign, maxPct)` counts a move only when price and previous close / NAV are positive finite numbers (JSON-cached `NaN` comes back as `null`, which `isFinite` / `isNaN` read as 0) and the move is within ±`Core.DAY_PCT_MAX` (25%, stocks) / ±`Core.MF_DAY_PCT_MAX` (15%, funds) of the previous value; otherwise the holding adds 0, `m.dayKnown` is false and an implausible move is flagged (`dayFlag`). Statement / manual prices never give a day change. `Analytics.aggregateStocks` sets `dayPct` to `NaN` for unknown moves, so they are not advances, declines, unchanged or movers.
- **MF previous NAV:** `fetchNav` asks mfapi for `?startDate=&endDate=` (last 14 days, IST) and falls back to `/latest`; `Core.parseMfLatest` sorts rows by date and keeps `prevNav` / `prevDate` only when the previous NAV is at most 7 days older. A cached AMFI / `/latest` NAV is used as the previous NAV within 7 days.
- **Last session:** while NSE is closed the Home hero, summaries, person / folder figures and movers say "Last session" instead of "Today".
- **FDs:** a matured FD is never closed automatically: it stays listed with a MATURED badge and counts in net worth (maturity value) and every FD total (Analysis › FDs too) until *Mark redeemed* or *Renewed*. `Core.fdRedeemed(h)` accepts `fdStatus` `'closed'` (stored value) and `'redeemed'`; only maturing-soon lists and the calendar export skip matured FDs. Tests: `node tests/lastsession.test.js`.

## New in 2.14.4

- **Opening cover:** the start-up splash (`#splash` in `index.html`, styles in `css/app.css`) is now a full-screen bull & bear cover (`img/cover-bull-bear.webp`, `.jpg` fallback). The picture keeps its 768 × 1376 shape at full screen height, so phones crop only the side edges and wide screens show the whole picture on `#111`; the animated gold "Dugar Family Portfolio" title sits inside the picture in the dark band under "FACTOR 68", so it never overlaps it. Tap to skip and the 7-second auto-close (then app lock) are unchanged; `prefers-reduced-motion` shows it static. The `.webp` is in the service-worker `SHELL`.

## New in 2.14.3

- Broker "Client Holding Report" PDFs (Scrip Name | Buy Qty | Avg Price | Buy Value | CMP | Current Value, e.g. Mehta Equities) are read properly: only table rows whose numbers check out (qty × CMP = current value) are imported, with avg price, buy value and CMP. The letterhead address, Board / Fax phone numbers, client line and Total are never imported as shares.
- Every imported share is checked online: the app searches NSE / BSE and compares the live price with the statement price, so the right company is picked (INDIAN RAILWAY at ₹82 = IRFC, not IRCTC; the two TATA MOTORS lines = TMCV and TMPV). Each row shows "✓ listed share" or "⚠ not found online"; a row not confirmed by the statement's own numbers and not found online is unticked.
- Address / phone lines are skipped in pasted text and any other PDF too; two shares with the same short name are no longer merged.

## New in 2.14.2
- **Account details from statements:** `Core.accountDetails(text)` reads the account block under a DP / broker letterhead (PDF lines, or the header lines above a CSV / XLSX table via `sheetMeta`): holder name, BO ID (CDSL 16 digits = DP ID 8 + Client ID 8; NSDL `IN` + 6 + 8), DP name (letterhead or *DP / Broker*), multi-line address, phone, e-mail, PAN (the letterhead's own PAN / phone / e-mail are excluded), holder type, account status, second / third holder, nominee status, branch, Ld code / UCC and holding-as-on date; merged into `textMeta` / `sheetMeta`.
- **Create or fill person and sub-folder:** `Core.matchAccount(state, meta, broker)` matches a sub-folder by BO ID / demat no. first, then trading code at that broker, then the person by PAN or exact name (or alias / full name) and the sub-folder by broker; a shared surname never matches. A BO-ID / trading-code match skips the *Whose holdings* step. `Core.accountPlan()` lists each field as Create / Fill / Differs (unticked suggestion) / already saved, shown editable at the top of *Review import*; `Core.applyAccountPlan()` writes only ticked rows. Person profile: full name, address, phone, e-mail, PAN, demat list entry. Sub-folder: broker, DP name, DP ID / Client ID / depository / BO ID, trading code, holder type, account status, second / third holder, nominee, branch, `stmtAsOn` (new optional fields, also editable in the folder forms; no migration needed). Tests: `node tests/accountimport.test.js`.

## New in 2.14.1
- **DP holding statement PDF import fix:** for depository / broker holding statements (`Core.looksLikeHoldingStatement`, `Core.parseDematStatement`) only rows anchored by a valid ISIN (Luhn check digit) with quantity × rate = value become holdings; address, phone, client / BO ID, Type / Category / Branch rows, Total / Grand Total, notes and page footers are ignored. Pledge / lock-in balances are added to the same ISIN's quantity (`pledged` kept, note "includes pledged"). Rows get the ISIN as Symbol / code (🔎 *Find symbols* now replaces ISIN symbols with NSE tickers) and Rate as current price. Holder name (Client Name without a colon) goes to the folder step; the DP's letterhead PAN is no longer taken as the holder's; the source is detected from the letterhead, not from security names; ETFs held in demat stay stocks. Tests: `node tests/dpholding.test.js`.

## New in 2.14.0
- **Live market** (`js/market.js`, `window.Market`; bridge `window.DP` built by `exposeBridge()` in `app.js`; loaded lazily about a second after start). Ticker bar `#liveBar` plus the *Live market* screen (`tab = 'market'`): Indian indices, world / commodities, watchlist, gainers / losers of your holdings. One Yahoo `spark` call (`range=1d&interval=5m`, 20 symbols) per batch, one request at a time; interval Auto (20 s open / 5 min closed), 10 s, 30 s, 1 min, 5 min; paused while hidden or when you press Pause; exponential back-off. Held stocks go through `DP.applyQuotes` into the normal quote cache (`applySparkQuote`); screens repaint at most every 8 s, never while typing or with a sheet open. Settings live in `localStorage` `fp_live_v1` (not in the encrypted portfolio). Speed is limited by the network layer (free relay about 18 requests / min).
- **Search engines**: *Everything*, *Live stocks* (`/v1/finance/search`), *Mutual funds* (`mfapi.in`), *News* (Google News RSS) and *Web* (13 shortcuts; sites without a public search URL use Google `site:`). `Market.openQuote()` shows price, chart, range, watchlist star and links.
- **Seven theme kits** in `css/themes2.css`: Ledger Paper, Terminal, Royal Gold, Sakura Pop, Cyber Edge, Nordic Frost, Solar Flare (system fonts; the Theme font picker wins). Kit menu surfaces (`.drawer`, `.bottom-nav`) apply only when no `html.menu-dark / menu-light / menu-custom` choice is set.
- Tests: `node tests/market.test.js`.

## New in 2.13.17
- **Recurring MF SIPs:** choose weekly or monthly installments, an amount and start date, and an optional duration. When the app opens, due installments are added using historical NAV; blank duration continues until SIP is switched off. The initial investment is kept as a separate base.
- **FD renewal rates:** renewal advice fills the rate for the new FD, the old FD keeps its original rate, and the renewal chain shows each term’s rate.
- **Navigation theme shortcut:** switch menu colours between Light and Dark directly from navigation.

## New in 2.13.16
- **Faster portfolio views:** reuses portfolio summaries during each render and avoids redundant screen rebuilds after refreshes with no new exchange prices.

## New in 2.13.15
- **MF SIP installments:** enter an installment amount and date, then fetch the scheme's historical NAV to calculate units. Non-trading dates use the latest NAV on or before the SIP date; manual unit entry remains available.

## New in 2.13.14
- **Startup fix:** corrected the menu-icon theme helper scope that stopped startup before the dashboard and controls initialized.
- **Candlestick screen fix:** avoids a rerender loop when no family stocks are saved and shows an add-stock message instead.

## New in 2.13.13
- **One analysis menu:** Stock Analysis, the family candlestick scan, and all fundamental sections are together under **Fundamental & stock analysis**. Old Stock Analysis and Candlestick links still open their section in the combined menu.

## New in 2.13.12
- **Menu icon styling:** choose current styling, theme-coloured icons, or distinct colours for navigation icons.

## New in 2.13.11
- **Startup and unlock:** the animated opening screen stays for 7 seconds while the app loads; the existing fingerprint/PIN prompt appears afterward.

## New in 2.13.10
- **Exit confirmation:** every exit attempt asks first; choosing Stay keeps the app open, and choosing Exit leaves without an “Open again” screen.
- **Menu colours:** choose to follow the app theme, force light or dark menus, or pick a custom colour.

## New in 2.13.9
- **No reopen screen:** after confirmed exit, a normal browser tab uses blank navigation only if `window.close()` is blocked.

## New in 2.13.8
- **Longer startup screen:** the animated opening splash stays for 5 seconds, while the app continues loading in the background.
- **Direct exit:** Menu Exit and Home Back close directly, with no exit confirmation and no “Open again” screen.

## New in 2.13.7
- **Merged analysis menu:** Stock Analysis is now the first secondary option inside **Fundamental & Stock Analysis**.

## New in 2.13.6
- **Clicked tile zoom:** quick tiles and menu destinations get a short 260 ms zoom pulse on click, including Stock Analysis, Candlesticks, Fundamentals and secondary pattern / field tiles.

## New in 2.13.5
- **Fundamental analysis menu:** a separate main-menu destination for Company & Stock, Valuation & Size, Return & Performance, Other Financial Metrics, Historical P/E and Shareholding Pattern.
- **Verified field display:** values are read from public source data where available; unavailable values are clearly shown as unavailable and never invented.

## New in 2.13.4
- **Candlestick pattern menu:** choose Hammer, Shooting Star, Doji, Bullish Engulfing, Bearish Engulfing, Morning Star or Evening Star to scan the latest available daily candle for every saved family stock.
- **Clear technical context:** each match explains the bullish, bearish or neutral meaning, support / resistance context and why confirmation and volume / trend context matter.

## New in 2.13.3
- **Animated startup screen:** the rose-gold opening splash now reveals the app icon with ripples and orbit accents, staggers the title and subtitle, and draws the market graph as the app finishes loading.

## Features
- Family portfolio across persons and sub-folders: stocks (NSE / BSE, long and short), mutual funds, FDs, PPF, EPF, NPS, gold, bonds, property, crypto.
- Live prices from NSE / BSE with Yahoo Finance fallback; MF NAVs from mfapi.in / AMFI.
- Statement import (Excel, CSV, PDF, pasted text) for most Indian brokers and CAS; FD receipt scan.
- Dashboard, reports (movers, volume and volume shockers, 52-week, all-time high / low, non-performers, events, shareholding, MF by broker, insights), sector analysis and heatmaps; any report can be pinned to the side panel; global search (2.11.0).
- FD calculator with maturity reminders; PAN / Aadhaar profile scan; encrypted backup (file or Dropbox). All data stays on the device.
- **New in 2.7.9:** FDs can be marked *Redeemed (paid out)* (called *Closed* in 2.7.9) or *Renewed* and then leave net worth and every total (still listed under *Closed / renewed*); one-tap *Add renewed FD*.
- **New in 2.7.9:** Reports › *New listings* (stocks you hold that listed in the last 12 months: listing date, approx. listing price = first month close, 1-month return, return since listing, your return).
- **New in 2.7.9:** *Not trading* virtual folder (Reports, Menu, side menu): stocks with no price found, no trade for 90 days or zero volume for 3 months, with the reason; optional move into a real "Not trading" sub-folder (Undo kept) and a manual value per share.
- **New in 2.7.9:** *Themes* section and colour kits, managed from Settings › Appearance & behaviour; optional 5-slot *Side panel* of shortcuts (Menu › Side panel); folder and person rows on Home tinted green / red by overall return (Heat data style).

## New in 2.13.2
- **Independent menu colour:** Settings › Theme offers Default (follows the selected app theme) or Dark (darkens navigation menus, the sidebar and tab bar without changing the rest of the app).
- **Reminders:** a Reminders screen in the main menu and dashboard card group FD maturity reminders and demat accounts missing DP IDs, with links to edit the account and a frosted-glass responsive style.
- **PDF chart choice:** Downloads keeps charts enabled by default; uncheck the option to omit charts from supported PDFs.

## New in 2.13.1
- **Fonts:** Settings › Theme › Font adds Roboto, IBM Plex Sans, Plus Jakarta Sans, Source Sans 3 (tabular / even-width figures for tables) and the Hindi-capable Mukta and Noto Sans Devanagari (Devanagari + Latin woff2 subsets with `unicode-range`, so Hindi names and ₹ render from the bundled font). Inter is marked *Recommended*. 19 font choices, all self-hosted in `css/fonts/` (OFL, see `FONTS-LICENSE.txt`) and precached in `sw.js`. Stored as `S.settings.font` ids `roboto`, `plex`, `jakarta`, `sourcesans`, `mukta`, `notodeva`.
- **MF statement PDF fix:** the *Folio summary* table followed raw holding order (so one person's folios could be split around another person's); it now uses the scheme table's person › folio order (`mfRows`), and schemes without a folio are summarised per fund house instead of being merged into one *Not recorded* row. `tests/pdfdocs.test.js` now expects the *Folio no. / broker* column introduced in 2.11.0 and checks the folio summary order.

## New in 2.13.0
- **Laptop / desktop layout (≥1000 px):** the drawer is always a permanent left sidebar, whatever the phone navigation style: brand + collapse button, search, menu with icons, *Settings* last, then *Viewing · folders* (opens the scope tree), update / install / exit and an account card (User ID only, no e-mail). The ≡ button or the topbar menu collapses it to an 80 px icon rail with tooltips (`settings.sidebar`, `html.side-rail`); *Side menu colour* can force a light or dark sidebar (`settings.sideTone`). Main content has no width cap and Settings rows flow in two columns. Height-only window resizes (phone address bar / keyboard) no longer re-render the dashboard.
- **Settings › Theme is one page for the whole look** (`renderThemesTab`, tab `themes`, first row of Settings): colour theme kits and every colour theme (all earlier themes kept), grid / layout (`settings.layout`), navigation menu (`settings.menuLayout`), font (`settings.font`), background pattern (`settings.pattern`), card style (`settings.cardStyle`), corners (`settings.corners`), side-menu colour (`settings.sideTone`), laptop sidebar expanded / icon rail (`settings.sidebar`) and data style, each with a small preview. Option lists and validation live in `js/themeopts.js` (`ThemeOpts`, Node-testable, `tests/themeopts.test.js`); `''` always means "follow the colour theme". *Settings › Behaviour* keeps back button, side panel and auto-refresh.
- **Eight navigation styles** (`MENU_LAYOUTS`, phones / tablets): Side menu, Grid menu, Tab bar, FAB menu, Bottom sheet, Three dots, plus new *Side rail* (`#navRail`, 72 px rectangular icon strip built from the drawer routes) and *Rudder* (`#navRudder`, floating bar with a centre hub that opens the navigation sheet). Tab bar is now fixed at the bottom in every grid / layout.
- **Fonts:** 13 choices. New bundled variable-weight woff2 (Fontsource, SIL OFL, precached in `sw.js`): Inter, Nunito, DM Sans, Outfit, Manrope, Lora, JetBrains Mono; plus Poppins, Montserrat, System, Classic serif and Rounded system. The font is set as the `--font` variable on `<html>` and applied before the app loads from `fp_ui_hint`.
- **Harbor theme restored** (green and blue, rounded cards, bundled Poppins) from the unmerged 2.12.0 Harbor branch.
- **Faster theme switching:** appearance taps update `<html>` attributes / classes and mark the choice in place (no full re-render) and are saved locally with one coalesced write (`saveUi`), without marking the portfolio changed, so no encrypted Drive upload runs per tap.

## New in 2.12.7
- **Six selectable navigation layouts:** side drawer, icon grid, bottom tabs, floating navigation menu, bottom sheet, or three-dot overflow. These change how the primary menu opens, not just its colours; choose one under **Settings › Appearance & behaviour › Navigation layout**. Themes are kept in Settings.
- **Detailed whole-family PDF:** includes every person's full profile, masked account identifiers, and all holdings instead of only the top 12 per person.
- **Charts or data-only PDFs:** choose whether to include portfolio charts in the whole-family, all-holdings and net-worth reports.
- **Excel workbook:** export the selected scope's profiles, statements and reports as a workbook with a separate sheet for each document/report.

## New in 2.12.6
- **Mutual fund names:** holding-row names wrap up to three lines, keeping the value and P&L column clear.

## New in 2.12.5
- **Stock Analysis fallback:** if there is not enough annual EPS / price history for a five-year P/E average, the comparison is marked unavailable and the chart-based technical analysis still loads.

## New in 2.12.4
- **Side menu clipping fix:** the full menu can scroll on smaller screens, long labels wrap instead of being cut off, and the desktop sidebar keeps its configured width.

## New in 2.12.3
- **Rose-gold market opening:** a full-screen rose-gold launch screen with a rising market chart, branded **Dugar MarketView** and **Dugar Family**. The app’s home banner, menus, install details and browser/PWA names use the refreshed brand.
- **Stock Analysis menu:** select only from shares already saved in **Stocks**; there is no free-ticker search. The page combines an educational guide with live daily / weekly RSI, 20 / 50 / 200 DMAs, recent cross and candle-pattern checks. Current and historical P/E are sourced from Screener.in where available. Piotroski score entry is manual; the public source does not supply a verified score or peer median. Market signals are informational, not investment advice.
- **Mobile navigation refresh:** the drawer, bottom tabs, floating add menu, bottom sheets and three-dot menu received refreshed styling. The dashboard grid includes Stock Analysis. In 2.12.7, the six navigation modes became independently selectable.

## New in 2.12.2
- **Empty-library onboarding:** nine clickable journeys cover family setup, manual holdings, statement imports, mutual-fund folios, fixed deposits, search, PDF downloads, backup / restore and Google Drive sync. Add-holding, MF and FD journeys guide users through creating a person and account first. Cards respond to mouse hover, touch and keyboard focus, with reduced-motion support.

## New in 2.12.1
- **Person summaries:** dashboard, Family screen, person view and net-worth table consistently show total amount, today's profit and total profit in that order. Person heatmap tiles and heat-tinted rows follow the selected Today / Overall P&L colour mode.

## New in 2.12.0
- **Four modern theme kits:** *Aurora Glass* (deep navy glass surfaces with cyan-violet accents), *Carbon Lime* (dark geometric style with lime controls), *Blossom* (soft pink Poppins theme), and *Cobalt Paper* (clean blue Montserrat theme). Each kit changes the cards, buttons, top bar, side menu, bottom navigation, sheets, quick-action tiles and menu presentation. Choose them in **Settings › Appearance & behaviour**.

## New in 2.11.0
- **DP ID + Client ID per broker account.** A sub-folder (folder) keeps `m.dpId`, `m.dpClientId`, `m.depository` (`NSDL` / `CDSL`) and `m.boid` (normalised BO ID: `IN300214` + `10234567`, or the 16-digit CDSL BO ID); `m.clientId` stays the broker's trading / UCC code. Pure helpers in `js/core.js`: `parseDemat`, `dematFields` (loose check: NSDL `IN`+6 digits + 8-digit client ID, CDSL 8 + 8 digits; a whole BO ID typed or pasted into the DP ID box is split; wrong formats only warn), `dematFromText` (all `DP ID … Client ID …`, `BO ID`, `Beneficiary ID`, `DP ID & Client ID` and bare `IN……` ids in statement / CAS text, with the `DP Name` before each), `dematMeta` (run by `sheetMeta` / `textMeta`: sets `meta.dpId / dpClientId / depository / boid`, `meta.demats` when a CAS has several), `migrateDemat` (in `Core.migrate`: folders with only an old `boid` get the split fields; idempotent). UI: fields in *Name / broker / DP ID* (`editSubFolder`) and the folder form (`memberForm`) with live NSDL / CDSL detection; import (*Whose holdings*) shows the demat ids and saves them to the chosen sub-folder when it has none (a CAS: the account whose DP name matches the folder's broker), warns when they differ; folder matching compares normalised ids. Shown on *Check accounts* (info flag *DP ID / Client ID not added* + *Add DP ID*; not counted as an issue), the person sheet (*Demat accounts*), the profile (*Broker accounts · sub-folders*) and PDFs (family profile and person doc: DP ID in full, client ID and trading code masked `XXXX3456`). In the app the client ID is masked (last 4) with tap to reveal.
- **Mutual fund broker / platform.** `Core.mfPlatform(h, folder)`: `h.mfBroker` (set in the fund's Edit form, *Broker / distributor / platform*, datalist `Core.MF_PLATFORMS`; empty = follow the folder) → the folder's broker → the statement source; `Core.canonPlatform` maps Zerodha / Coin → *Zerodha Coin*, CAMS → *Direct · CAMS*, KFintech / Karvy → *Direct · KFintech*, CDSL / NSDL CAS → *Demat · CDSL / NSDL*, etc. Shown on MF rows (*via …*), the wide table, the fund sheet holder lines and detail, Mutual funds screen (*By broker / platform* card + filter chips, `mfFilter.plat`), sort *Broker / platform* (all lists, grouped), new **Reports › MF by broker** (`rpSec = 'mfbroker'`), person sheet and profile, and PDFs: MF statement column *Folio no. / broker*, *By broker / platform* table, person doc table, new report PDF *Mutual funds by broker*.
- **Reports in the side menu / side panel.** Every report (`RP_SECTIONS`) and analysis view (`AN_SECTIONS`) is a destination `rp:<key>` / `an:<key>` (`reportDests()`, icons and labels in `RP_META` / `AN_META`) for the side panel slots, its picker and search. Side menu: collapsible **All reports** group under *Reports* (`#drawerRp`, open state `settings.drawerRpOpen`) with a 📌 per report (always visible; pinning turns the side panel on). Each report page has a *📌 Add to side panel* button.
- **Volume vs average.** `ensureAvgVol()` loads Yahoo spark `range=3mo&interval=1d` for held stocks once per IST day into `CACHE.avgVol` (`Analytics.parseAvgVolume`: mean of the earlier bars, today left out). `Analytics.buildReports(…, avgVols)` adds `avgVol`, `volX`, `R.volShock` (≥ `Analytics.VOL_SHOCK` = 2×) and `R.volVsAvg`; *Reports › Volume* shows *⚡ Volume shockers* and *Volume vs 3-month average*; the Volume PDF has the shockers table.
- **Global search.** `js/gsearch.js` (`window.GSearch`; node `require`): `build(state, {dests, folderLabel, platform})` indexes stocks (one entry per symbol), mutual funds (scheme code, ISIN, broker code, folio, platform), FDs (bank, FD no., holder, nominee), other assets, people (aliases, full name), sub-folders (broker, DP ID, trading code), screens and reports; `query` ranks by token prefix matches; `group` orders the result groups. Opened from 🔍 in the top bar (`#btnSearch`), the top of the side menu (`#drawerSearch`), the top of the side panel (`#spSearch`), the *Search everything* shortcut (`act:search`), Ctrl/⌘+K or `/`. Enter opens the best match; recent searches are kept for the session.
- **Side panel redesign.** Bigger rail (78 px tiles, 28 px icons, 12 px two-line labels), a 30 × 92 px edge handle with a 48 px touch area, and a frosted glass look: `backdrop-filter: blur(24px) saturate(180%)`, a sheen gradient, a white inner highlight, a soft shadow and 22 px / 16 px corners, light and dark (`html.dark`, Midnight, Gadget). It falls back to a solid colour when backdrop-filter is not supported and with `prefers-reduced-transparency: reduce`. The docked rail on wide screens now reserves 112 px.
- **App icon.** Red charging bull (`icons/icon-192.png`, `icon-512.png`, `maskable-192.png`, `maskable-512.png` (bull inside the 80 % safe zone on white), `apple-touch-icon.png`, `favicon-32.png`; same file names, made with ImageMagick from the 1024 px original). The splash, side menu, lock, sign-in and dialogs already use `icons/icon-192.png`.
- Tests: `node tests/v211.test.js` (demat parsing / fields / CAS text / migration, MF platform, average volume and shockers, search, PDF masking and broker columns); `tests/pdfdocs.test.js` updated for the *Folio no. / broker* column. (`tests/pdfdocs.test.js` writes to `/tmp/t/`: create it first.)

## New in 2.10.1
- **Angel One mutual funds, all of them:** `MfCodes.reclassify` (js/mfcodes.js) runs on every app open, Drive load, backup restore, import and render (idempotent, no one-time flag; 2.10.0 checked only once). It moves any stock holding whose symbol / ISIN / name is a Morningstar code (`0P` + 8, `F0000` + 5; any case, `.BO` / `.NS` / `-BSE`, `BSE:` prefix, spaces), an MF ISIN (`INF...`) with no ticker, or a scheme name (Fund / Direct Plan / Dir Gr / IDCW, not ETF / BeES) with no NSE / BSE quote, in every folder. Moved rows are kept in `fp_state_v1_premf` for Undo (per holding; undone ones get `keepStock` and are not moved again); `fp_state_v1_pre210` still holds the first untouched copy. A moved copy that duplicates an MF re-imported into the same folder (same code, same units) is dropped.
- **Resolution chain:** remembered map (`S.mfCodeMap`, keyed by Morningstar code, MF ISIN or `N:<name>`) → built-in map of ~300 Morningstar codes (Yahoo fund name matched to mfapi.in with the same plan and option, built 30 Nov 2026) → scheme name in the statement → Yahoo search `<code>.BO` / `<code>` / chart `longName` → mfapi.in search (full name, then AMC + first words) with a stricter picker (plan, Growth / IDCW, payout / reinvest, no institutional / series / unclaimed). Sure matches are saved; unsure ones get a suggestion. Runs 2.5 s after open, after Drive load and after import; failures retry after 30 min.
- **Funds to confirm** card (highlighted) on Home and the Mutual funds screen: *Use* the suggestion or *Search* mfapi.in to pick once. Fund screen: *Change scheme* for a fund that came with a code.

## New in 2.10.0
- **Downloads** (*Settings › Downloads · PDF*, Home tile; `?tab=downloads`): one list of everything downloadable as a PDF, for *Whole family*, one person or one sub-folder, each with **⬇ PDF** and (where `navigator.canShare` supports files) **📤 Share**; **Download all** as one combined PDF or **All as ZIP** (separate PDFs). Items: whole family full profile (persons, sub-folders, brokers, net worth split by person and asset class, top holdings per person), each person's personal details and holdings (profile fields, IDs and bank / demat numbers masked to the last 4), mutual fund statement (scheme, folio no., units, NAV, avg NAV, invested, value, gain, gain %, XIRR, grouped person › folio, person subtotals, folio summary with fund house), FD statement (bank, FD no., holder, nominee, principal, rate, start, maturity, maturity value, value today, status / renewal instruction, bank-wise DICGC exposure, redeemed / renewed listed apart), stocks, other assets, all holdings, every report (net worth & returns, gainers / losers, volume, day range, 52-week, all-time high / low, non-performers, biggest holdings & concentration, events & dividends, new listings, not trading, insights, sector & industry, market cap, asset mix, FD ladder, income, tax view) and the Documents index (list only, files stay in the vault). Profile and documents items ask for the app PIN when one is set.
- **PDF engine, fully offline:** `js/pdfdocs.js` (`window.PdfDocs`; node `require`) builds doc specs from the state (pure, tested) and renders them with vendored **jsPDF 2.5.2** (`lib/jspdf.umd.min.js`) + **jspdf-autotable 3.8.4** (`lib/jspdf.plugin.autotable.min.js`), loaded only when a PDF is made. `lib/pdf-fonts.js` embeds Poppins Regular / Bold (SIL OFL) subset to Latin + **₹** (U+20B9), so the rupee sign renders. Design: gradient header band in the current theme's `--accent` / `--accent2` (darkened if too light) with app name, title, person / scope and generation time (IST); coloured section headings; KPI cards; striped tables with coloured header row, person group rows, subtotal and total rows; gains green, losses red; masked IDs; footer with page *n of N*. Lakh / crore formatting via `Core.fmtINR / fmtShort`. ZIP = store-only writer with CRC-32 (no extra library). Files save with `Blob` + `a[download]` (Android Chrome: Downloads folder).
- **Folio numbers for mutual funds:** `h.folio` on MF holdings. Import reads a *Folio / Folio No. / Folio Number* column (new mapping field) and CAS / RTA text (`Folio No: 1234567/89` lines apply to the schemes below them); the import review has a Folio column; sync updates it. Typed in the MF Add / Edit form. Shown on MF rows (`Folio … · units`), in each holder line of the fund sheet (*Folio not added* when missing) and in all MF PDFs. The same scheme in two folios stays two holdings (`Core.holdingKey` includes the folio).
- **Angel One fund codes:** `js/mfcodes.js` (`window.MfCodes`). Morningstar ids (`/^0P[0-9A-Z]{8}$/`, also `F0000…`, optional `.BO`) in the symbol / ISIN / name column make the row a mutual fund (`d.msId`); MF ISINs `INF…` without a ticker too (ETFs with a ticker stay stocks). Scheme resolution: built-in list (`0P0001RK6R` → AMFI **152082** *HDFC Pharma and Healthcare Fund - Direct Plan - Growth Option*), remembered picks (`S.mfCodeMap`), the scheme name in the statement, or Yahoo search (`0P….BO` long name, e.g. *HDFC Pharma and Healthcare Dir Gr*, abbreviations expanded) → mfapi.in search → best Direct/Regular + Growth/IDCW match; when not sure the user picks once (*Funds to confirm* card / *Choose scheme*) and it is remembered. Until known the fund is valued at the statement price (`h.lastNav`). **One-time migration** on load moves such holdings from stocks to MF (units = qty, invested = qty × avg, id kept); untouched copy in `fp_state_v1_pre210`, notice with **Undo** on the Mutual funds screen (`settings.mfMig210`). NAV then comes from AMFI / mfapi.in; they no longer appear in *Not trading*.
- `sw.js` precaches the new JS, the PDF libraries and the font (offline PDFs). Storage keys unchanged (`fp_state_v1`, IndexedDB `dugar_portfolio_vault`).
- Tests: `node tests/mfcodes.test.js` (code detection, bundled mapping, name expansion, scheme pick, Angel One sheet and PDF-text import, folio column and CAS folio lines, migration, re-import matching) and `node tests/pdfdocs.test.js` (catalog, family / person / MF / FD / report / documents specs, masking, safe text, ZIP validity).

## New in 2.9.0
- **Account + encrypted Google Drive sync, no server.** New files: `js/config.js` (`GOOGLE_CLIENT_ID`, Drive file names), `js/account.js` (`window.Account`: User ID / password / Recovery Key rules, key ring, sync envelope, sync decision, fingerprint wrap), `js/gdrive.js` (`window.GDrive`: Google Identity Services token client, userinfo, Drive v3 `appDataFolder`, Gmail send). UI in `js/app.js` (*Settings › Account & Google Drive sync*, sign-in screen). With `GOOGLE_CLIENT_ID = ''` the app shows *Google sign-in not set up yet* and stays local-only; without an account nothing changes.
- **Sign-up** (*Create account*): User ID (4–20 of `a-z 0-9 . _`, stored lower-case) + typed Gmail → *Continue with Google* (GIS token client, scopes `openid email profile https://www.googleapis.com/auth/drive.appdata`, `login_hint` = typed Gmail) → `userinfo` must say `email_verified: true` and the email must be the typed Gmail (case, dots, `+tags`, googlemail.com ignored) or sign-up stops; an existing profile in that Drive also stops it. Then the sync password (≥ 10 characters, strength meter: length, character classes, common words, User ID / email name, repeats; score ≥ 3 of 4) and the **Recovery Key** (160 random bits, Crockford base32, `XXXX-XXXX-…` 8 groups; typo-tolerant O/0, I/L/1) shown once with Copy, Download (.txt) and *Email to me* (Gmail send, below); *I have saved my Recovery Key* must be ticked.
- **Encryption** (`Account` on top of `Secure.crypto`, which now also exports `deriveKey / importAes / aesEnc / aesDec / gzip / gunzip`): a random 256-bit data key (DEK) encrypts the payload with AES-256-GCM (gzip first); the DEK is wrapped by a PBKDF2-SHA256 (310 000 rounds) key from the password (`wp`) and one from the Recovery Key (`wr`); `kid` = SHA-256 check of the DEK. Drive file `dugar-portfolio.enc` = `{ fmt:'dugar-sync', v:1, kid, keyring, iv, ct, z, stamp, userId, appVersion, savedAt }`, payload = `{ state, secure (the API-key vault record, still under its own passphrase), docs? }` (documents only with *Include documents* on). A plaintext `dugar-portfolio-profile.json` (`userId, email, created, appVersion, updated`) sits next to it. Both live only in the user's Drive `appDataFolder` (hidden, app-only). Drive REST v3 multipart upload (`POST` create / `PATCH` update), `appProperties.stamp` = version stamp.
- **Sync.** Every `save()` stamps the change (`localStamp`) and uploads 8 s later while signed in to Google; also when the app goes to the background. After sign-in (same tap) the app gets a Google token and checks Drive: `Account.decide(localStamp, syncedStamp, remoteStamp)` → upload / download (Drive copy newer: applied, safety copy in `fp_state_v1_pre_sync`) / **conflict** (both changed: *Keep this device's copy* or *Use the Drive copy*) / nothing. *Sync now*, *Restore from Drive*, *Sign out* (uploads pending changes first, forgets the token and the key, shows the sign-in screen), *Remove account from this device* (data stays). The signed-in Google account must be the account's Gmail.
- **Sign-in screen** whenever the app opens on a device with an account (replaces the PIN lock there), and again after 30 min in the background: User ID + password (one generic error), **fingerprint / Face ID** after *Turn on* (`Secure.bio` WebAuthn: the DEK is wrapped with a key from the PRF extension where the browser supports it, else with a non-extractable AES key kept in IndexedDB `dugar_portfolio_keys` behind the biometric check), *Forgot User ID?*, *Forgot password?*. **New device:** *I already have an account* → Google sign-in → profile + Drive copy → password → data replaces this device's (asks first when the device has holdings).
- **Forgot User ID:** Google sign-in → profile file → User ID shown; *Email it to …* asks Google for `https://www.googleapis.com/auth/gmail.send` only then (incremental consent) and sends “Your Dugar Portfolio User ID” to that Gmail (`users.messages.send`, RFC 2822, UTF-8). **Forgot password:** Google sign-in → Drive copy → Recovery Key unwraps the DEK → new password (strength check) → key ring re-wrapped and the Drive copy re-sealed unchanged (same stamp); the old password stops working, the Recovery Key stays the same; fingerprint sign-in must be turned on again.
- **Network:** Google hosts are called directly with `fetch` and the in-memory access token (about 1 h; never stored). `js/net.js` routes `accounts.google.com`, `*.googleapis.com`, `*.googleusercontent.com` direct only (never via r.jina.ai / rss2json / a custom proxy). `sw.js` never intercepts or caches them (cross-origin) and pre-caches the new JS files. There is no CSP meta tag in `index.html`, so nothing else to allow-list.
- **Setting up Google sign-in:** In Google Cloud Console, open the project that owns the OAuth client ID in `js/config.js`; enable **Google Drive API** and **Gmail API**. For its OAuth consent screen (External), add every Gmail account that should use the app under **Audience / Test users** while publishing status is **Testing**. In the OAuth **Web application** client, add these exact **Authorised JavaScript origins** (scheme + host only, no path): `https://brassberrynine.github.io`, `https://brassberrythree-cpu.github.io` and `https://brassberryeight.github.io`; add `http://localhost:8080` only for local testing. No redirect URI is needed for this token flow. The Pages deployments are under `/brassberry2/`, but Google origins must not include that path. The client ID is public, not a secret. A Google **“Access blocked”** screen usually means the signed-in account is not on the test-user list, the origin is missing, or the OAuth client belongs to a different project; adding another email to the app code will not resolve those Google Console settings. Google verification is needed before allowing general users and for Gmail-send scope approval.
- **Limits:** Google tokens last about an hour and the GIS window opens only from a tap, so when the token has expired the quiet auto-upload waits (*waiting for Google sign-in · tap Sync now* in Account and the side menu) until the next tap on Sync now or the next sign-in. Data on the device itself is stored as before (browser storage, not encrypted at rest); the sign-in screen gates the app UI. Documents are synced only with *Include documents* on (large files make uploads slow). Drive keeps one current copy (no history).
- Tests: `node tests/account.test.js` (User ID / Gmail / password rules, Recovery Key, key ring with password and Recovery Key, forgot-password re-wrap, envelope round trip and tamper / foreign-key refusal, sync decisions, Gmail RFC 2822 builder, Drive multipart body and appDataFolder query, config).

## New in 2.8.3
- **Maturity instruction** (`h.maturityInstr`: `renew` Auto renewal / `withdraw` Withdraw on maturity / `unsure` Not sure) on the FD form, next to Nominee. Prefilled by the scan: `FdParse` now also reads `Auto Renewal : Yes / No`, `On maturity : Renew … / Credit to SB a/c`, `Mode of renewal: Auto` besides `Maturity instruction(s)`; the terms sentence “in case of auto renewal…” is ignored. Shown on the FD card (“On maturity: auto renewal”).
- **“Auto-renewed or Withdrawn?”** A matured FD (maturity date ≤ today) that is still active (no Redeemed / Renewed outcome) shows this question on its FD card and in the dashboard's *Fixed deposits* card (the button matching the instruction is highlighted). **Withdrawn** → `fdStatus 'closed'` (Redeemed, the 2.8.0 mechanism, with Undo). **Auto-renewed** → `fdStatus 'renewed'` and *Add renewed FD* opens: same person, folder, bank, holder name and instruction; principal = old maturity value; start = old maturity date; same tenure.
- **Renewal advice copy.** *Add renewed FD* has a *Renewal advice copy* box (the FD scanner): the advice is scanned with the 2.8.1 pipeline to fill the new FD, and the file is saved via the Documents store (`Vault.putDoc`, folder *FD receipts*, `kind: 'renewal'`, `holdingId` = new FD, `linkedHoldingIds` = [old, new]). Its id goes into `renewalDocIds` on both FDs; both show **📄 View renewal copy** (several copies → a picker; a copy deleted in Documents is dropped from the list). The scanner's file list on an FD includes copies linked to it.
- **Renewal chain.** `renewedFrom` / `renewedTo` (2.7.9) are shown as links on the cards (“↻ Renewal of …”, “→ Renewed as …”) and the FD form lists the whole chain (oldest → newest, each with its copy).
- **Reminder.** When a renewed FD is saved without a copy, a toast reminds to attach it (worded for auto-renewal when the old FD was set to auto-renew), and the renewed FDs show **📎 Attach renewal copy**: with the renewed FD already added the file is just linked to both; without it, *Add renewed FD* opens and scans the file.
- Tests: `node tests/fdparse.test.js` (maturity instruction wordings).

## New in 2.8.2
- **FDs grouped Person › Bank** (`js/fdgroup.js`, browser `window.FdGroup`, node `require`). The FDs screen shows each person with their FD count and total (value today; matured-not-redeemed at maturity value), then one collapsible sub-group per bank with its count and total, then the FD cards (matured first, then by days left). A *Person › Bank / By maturity* switch keeps the old single list (`settings.fdGroup = 'list'`). Grouping is by data fields: person = the FD folder's `personId`, bank = `h.bankShort`; no extra folders per bank.
- **Bank short names** (`FdGroup.bankShort`): Union Bank of India → Union Bank, HDFC Bank Ltd → HDFC Bank (HDFC Ltd stays HDFC Ltd), Kotak Mahindra Bank → Kotak, State Bank of India / S.B.I. → SBI, ICICI, Axis, Bank of Baroda, PNB, Canara, IDFC First, Yes Bank, IndusInd, Bank of India, Central Bank, IOB, Indian Bank, Post Office / India Post → Post Office, small finance banks (AU SFB…), NBFCs (Bajaj Finance…); unknown banks keep their name without Ltd / Limited. Stored as `h.bankShort`, set on every save and derived once for existing FDs on load (`FdGroup.migrateFds`). The *By bank* chart uses the short names.
- **Holder → person on add.** The FD form now starts with *Holder (person)* (all persons, plus *+ New person…*), *Folder* (that person's FD folder: kind `fd`, else a folder named Bank / FD; when there is none a new “<Name> · FD” folder of kind `fd` is created on save) and *Name on receipt* (`h.holderName`). A scanned holder name (or one typed in) is matched with `FdGroup.matchPerson`: case, spacing, titles (Smt., Shri…), word order, initials and OCR slips are tolerated (token + whole-name edit distance; `YINORA DEVI DUGAR` → Indra Devi Dugar, score 0.87); “X HUF” never matches “X”. Confident (≥ 0.8 and 0.08 ahead of the next person) → the person and folder switch by themselves; otherwise a box asks: the closest persons, *+ New person “Name”* (opens the person form prefilled) or *Keep*. A person picked for an unsure name keeps the receipt name as an alias, so the next scan matches. Replaces the 2.7.5 name warning. Renewals keep the earlier FD's person and only warn.
- Removed the unused `ocrSparse` (2.7.4 sparse pass; 2.8.1 does that pass inside `fdOcrCanvas`).
- Test: `node tests/fdgroup.test.js`.

## New in 2.8.1
- **FD scan of Union Bank "Term Deposit Advice" (Fresh Renewal) screenshots / PDFs.** Before, only the FD number was read: the values are light grey italic in a table with the header row above the value row, and tesseract skipped them on the raw phone screenshot. Now bank, holder name (`Customer Name/s 1)…`), FD no., principal, rate, tenure, value date, maturity date, maturity value, renewal flag, CIF and payout account are read.
- **OCR preparation** (`js/fdocr.js`, browser `window.FdOcr`, node `require`): images are upscaled to ~2200 px on the short side (max 3x, long side ≤ 4800 px), turned grey, contrast-stretched (1st–99.5th percentile) and light grey darkened (gamma) before tesseract. Pipeline in `js/app.js` (`fdFileToText` → `fdOcrCanvas`): 1) page pass; 2) if the table values are missing, the value row is found in tesseract's lines (`valueRowLine`), cut into cells at the table borders (`bandCells`) and each cell is read 2x enlarged in single-line mode, an empty cell again thresholded; it is added to the text as `FD table row: a | b | …`; 3) only if still few fields: a thresholded page pass and the sparse-text pass. PDFs use their text layer first and are OCR'd (rendered at 3x) only when it has too few FD fields.
- **Column tables** (`FdParse.parseTableRow` / `bestTableRow` in `js/fdparse.js`): values in a row are taken by kind, so the column order does not matter: two dates (earlier = value / start, later = maturity; ISO `2025-02-05` and `20250205`), two amounts (smaller = principal, larger = maturity value; ratio > 3 rejected), tenure (`456 days 0 month 0 year`, OCR `dmys`, `O month`), rate (`6.7`, `67` → 6.7, `675` → 6.75, `6&7`) and the account number. Row values win over label search.
- **Renewal advices:** when start + printed tenure ≠ maturity date but maturity − tenure falls after the value date, the start becomes maturity − tenure (the current term; here 2026-05-07 → 2027-08-06, 456 days) and the printed value date is kept as `firstValueDate` (shown in the scan result and Notes). The letter's own `Date:` is never taken as start or maturity; dates more than 15 years ahead are OCR misreads.
- Tests: `node tests/fdparse.test.js && node tests/fdocr.test.js && node tests/daychange.test.js`. The Union Bank case uses the text the bundled tesseract.js (`lib/ocr`, eng) produced from the real screenshot with this pipeline.

## New in 2.8.0
- **Themes section.** Its own screen (`tab = 'themes'`), opened from *All themes ›* in Settings; theme selection and previews are accessible from Settings only.
- **Two new theme kits** from the reference designs: **Atom** (`data-theme="atom"`: charcoal header band and balance card, white cards with 24 px corners, mint-to-teal gradient buttons / KPI tiles, rounded square grey icon tiles, outline bottom-bar and menu icons, Poppins) and **Gadget** (`data-theme="gadget"`: deep navy `#0f1f3d` hero, menu and sheet headers, white cards, green `#1aa37a` buttons, orange / purple / blue / green icon chips, pill inputs and chips, Montserrat). Each restyles background, cards, fonts, buttons, top bar, side menu, bottom bar, sheets, the home banner and the + button. Fonts are bundled in `css/fonts/` (OFL, Latin subsets, ~80 KB) and pre-cached by `sw.js`; ₹ and other glyphs fall back to the system font.
- **+ button on every screen** (`#gFab` in `index.html`): opens a small chooser (Add stock, Add mutual fund, Add FD, Other asset, Import statement). It sits above the bottom bar (`--bn-h` is measured per theme), back / Esc / tap outside close it. The old per-screen + buttons on Holdings and FDs are gone.
- **FD maturity.** Nothing closes an FD automatically. A matured FD stays in net worth and all totals at its maturity value (the receipt's maturity amount when known) with a *Matured – not redeemed* badge, listed first on the FDs screen, until it is marked **Redeemed** (paid out; stored as `fdStatus: 'closed'` for backward compatibility) or **Renewed**. Only those leave the totals.
- **FD receipt parser** moved to `js/fdparse.js` (browser `window.FdParse`, node `require`). Amounts are taken from the same line / cell as their label; dates, years 1900–2100, PIN, phone, account / FD numbers, IFSC, percentages and tenures are masked first; an amount must be ≥ ₹1,000 and < ₹100 crore. Missing principal = maturity ÷ growth factor (full quarters compounded, leftover days simple). Test: `node tests/fdparse.test.js`.
- **Today's P&L fix** (`js/core.js` `stockMetrics` / `mfMetrics` / `dayMove`). Root cause: quotes are cached as JSON, where `NaN` becomes `null`, and `isFinite(null) === true`, so a missing previous close became 0 and the holding's whole market value counted as today's gain (same for AMFI NAVs without a previous NAV). Now a day change needs a market price from a quote of the latest session (not stale), a previous close > 0 and, for funds, a NAV dated the latest trading day or the one before; a previous close is no longer carried over from an older day's quote; a holding moving > ±25% of its value is left out and flagged (*⚠ n left out* under Today). Test: `node tests/daychange.test.js`.

## What's new in 2.5.0
- **Responsive cards and grids.** Phones (360–430 px) and computers, in all three layouts. Fixes the *Cards / grid* layout, where the layout picker's `.layout-grid` CSS class also matched `body.layout-grid` and squeezed the whole app into 150 px columns (now `.layout-pick`). Grids use `auto-fit` / `minmax`, KPI tiles are two across on phones, and nothing scrolls sideways. Tables that are not turned into cards (asset mix, returns, market cap) scroll inside their own card. Mobile card tables are marked `.tbl-wrap.cardwrap`.
- **Market cap split.** Large / Mid / Small / Micro by SEBI / AMFI rank (top 100 / 101–250 / 251–500 / rest), plus ETF. Shows as a chart, a table and filter chips in **Stocks**, in **Analysis › Market cap** and in the dashboard allocation chips. The app has no market-cap feed, so it uses a built-in snapshot of well-known NSE symbols (`Core.capOf` in `js/core.js`, approx. AMFI list H2 2025). Stocks not in it show as *Unclassified*. You can set the bucket for any stock; it is saved in `state.capOverride` and kept in backups.
- **Exit confirmation.** Menu › Exit app and back on Home both ask “Exit Dugar Portfolio?” Yes / No. Android Chrome skips history entries added without a tap, so back used to leave without asking. The guard entry is now added again after the first real tap. Yes closes the installed app; in a normal browser tab (which a page cannot close) it shows a “closed” screen. In an installed app window on a computer, closing the window gets the browser's own “Leave?” question.
- **Branding.** “Dugar Portfolio” with “Dugar Family Portfolio” below it in the header (Home), splash, side menu, page title and installed-app name.
- **Stocks, Mutual funds and Fixed deposits menus.** Each has its own entry (side menu, bottom bar, quick tiles, app shortcuts) with its own list, totals and charts. *All holdings* stays.
- **Heatmaps.** For the whole family or the person / folder picked at the top. Red = loss, green = gain, colour strength by % change: today's change (full colour at ±4 %) or overall P&L % (±40 %). Shows stocks or all assets, plus a family heatmap with one tile per person.
- **Net worth and returns.** The dashboard hero shows returns for this year (since 1 Jan), this quarter and yearly (XIRR from buy dates, else CAGR, else simple return). A table gives the whole family and each person. Start-of-period values are the stock's month-end close (Yahoo monthly spark, cached in `CACHE.stats`), the fund's NAV (mfapi.in history, `CACHE.mfRef`) and the FD's accrued value. Holdings bought later start at cost. PPF / EPF / other assets have no price history and are left out, with the coverage shown.
- **Home banner.** A stock-market illustration (`img/market-hero.svg`, bundled and pre-cached) on the Home screen only.
- **FD calculator.** Uses principal, rate, start date and tenure / maturity date. Compounding is quarterly by default (Indian bank standard). It shows the maturity amount, interest at maturity, today's value, interest so far, effective yield and days left. A missing rate is worked out from the receipt's maturity amount, and a missing principal from the rate and maturity amount. The calculation shows in the FD form, in the new Fixed deposits menu, and after scanning a receipt.
- **PAN / Aadhaar extraction.** Profiles › Scan, or inside a profile and its Edit form: photo or PDF, OCR on the device (`lib/ocr`, PDF pages rendered with pdf.js). It reads name, father's / guardian name, date of birth, gender, PAN (`[A-Z]{5}[0-9]{4}[A-Z]`), Aadhaar (12 digits, shown masked `XXXX XXXX 1234` until you tap Show) and address (Aadhaar back). A review sheet lets you edit and untick fields before saving. Nothing is uploaded. Profiles gain *Father's name* and *Gender* fields.

## What's new in 2.1.0
- 13 themes (Settings › Appearance & behaviour).
- Back button option: go back to the previous screen and exit only from Home (default), press twice on Home to exit, or always exit.
- Dashboard tiles are tappable: Advances / declines opens the list of advancing and declining stocks (heatmap or colour list, default set in Settings); Dividends opens dividend earned by each share; Holdings and In profit open the filtered holdings list.
- Update button: Menu › Check for updates (also Settings and About). The app also checks `version.json` on its own.

## What's new in 2.4.0
- **Company names instead of ISINs / numbers.** Holdings imported with only an ISIN or a numeric code (e.g. NLC India from an Upstox / broker statement, `INE589A01014` or `513683`) are shown by company name everywhere: holdings (list and combined view), dashboard tiles and treemap, advances / declines, heatmaps, reports, insights and analysis. Order: the name in the import file → names already resolved on the device (`state.names`, kept in backups) → a small built-in ISIN / BSE-code list (`Core.KNOWN_NAMES` in `js/core.js`) → the name from the price quote → a Yahoo Finance search by ISIN / code (needs network; at most 15 lookups per refresh, a miss is retried after 24 h). The ISIN stays visible as secondary detail.
- **Market indices heatmap.** Nifty 50, Sensex, Bank Nifty and the other benchmark and sector indices are shown as a heatmap tile grid (green / red intensity by today's % change, same colour scale as the advances / declines heatmap; full colour at ±2 %, India VIX coloured inversely). Benchmarks first, sectors sorted by move, up / down count, legend; tap a tile for level and previous close. On the dashboard, Reports › Heatmaps and Analysis › Sector-wise.
- **Exit confirmation is enforced.** On the Home dashboard, back always shows a Yes / No dialog "Exit Dugar Portfolio?" (browser, installed PWA and Android app). The older back-button choices (exit without asking, press twice, always exit) are retired and existing settings are migrated. Menu › Exit app asks the same. Back while the dialog is open = No.
- **Three screen-density layouts** (Settings › Appearance & behaviour › Screen density, separate from navigation style and colour themes, saved on the device): *Classic*, *Compact* (dense lists, smaller cards, 4-across KPIs, tighter tables), and *Cards / grid* (big tile dashboard with quick-access tiles and rounded large KPI tiles).
- **"Dugar Family" splash** for about 1.5 s when the app starts (app icon, current theme colours, fades out, tap to skip).

## Releasing an update
1. Change the files.
2. Bump `APP_VERSION` in `js/app.js`, `VERSION` in `sw.js`, and `version` (+ notes) in `version.json` to the same number. Add any new file to the `SHELL` list in `sw.js` so it works offline. Run `node --check` on the JS files and `for t in tests/*.test.js; do node $t || break; done` (every test file must end with *all checks passed*).
3. Commit / push. Installed apps show "Update available"; tapping Update now refreshes the app files (portfolio data is kept).

## What's new in 2.3.0
- Back on Home asks before exiting (default; Settings › Back button).
- Import: asks whose holdings and which account, reads holder / PAN / client ID / as-on date from the file, shows differences and applies the latest. Upstox xlsx and Mehta Equities PDF (rotated pages) parsed; rows without a symbol keep the statement price.
- Settings › Brokers, banks & accounts.
- Holdings: Unlisted, delisted & zero-value section; per-stock Listing status.
- Advances / declines column list; dashboard allocation chips.

## What's new in 2.2.0
- Profiles (menu): per-person name, DOB, PAN, Aadhaar, banks; Scan PAN / Aadhaar fills them from a photo.
- FD scan: PDF / photo of an FD receipt fills bank, principal, rate, dates, FD no., maturity amount. OCR runs on the device (lib/ocr, tesseract.js). Receipt saved to Documents › FD receipts.
- FD maturity reminders (Settings): dashboard card, notifications, .ics / Google Calendar.
- Documents (menu): folders for FD receipts, ID proofs, etc.
- Analysis (menu): sector-wise (Yahoo sector data, editable), industry, concentration, asset mix by person, FD ladder + ₹5 L DICGC check, income, tax view.
