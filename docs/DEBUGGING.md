# Debugging

## Old version still showing (stale service worker)
- Settings › App › Check for updates (reads `version.json`).
- Each release must bump `VERSION` in `sw.js`; the new worker deletes older `b2-web-*` caches on activate.
- By hand: DevTools › Application › Service workers › *Unregister*, then *Storage › Clear site data* (this also clears saved data — export a backup first), or just hard-reload twice.
- On a phone PWA: close the app fully and reopen; it updates on the next start.

## Prices fail / "relay busy"
- `js/net.js` limits the shared relay lane to **18 requests per minute** (others: 10, 8, 120). A 429 or "too many requests" pauses that host for 60 s; the toast says "price relay busy – try again in a minute".
- Your own relay answers `origin not allowed` (403) when the site's origin is not in `ALLOWED_ORIGINS` — add exactly `https://<site>` (no path) and redeploy. A wrong `X-Relay-Token` is refused too.
- NSE needs its cookie warm-up and BSE a Referer, so direct browser calls fail with CORS errors; that is expected — the relays handle them.

## CORS errors in the console
Cross-origin calls (Yahoo, NSE, BSE, mfapi, AMFI, news) go through `js/net.js` relays. A CORS error on a direct call is normal fallback behaviour; check that at least one relay route succeeds. Google / Drive / Gmail are called directly and must not be proxied.

## OCR / FD scan
- Tesseract loads from `lib/ocr/` on the first scan (large, cached afterwards). Slow phones: wait for the % progress.
- Poor results: use the PDF if it has text (no OCR needed), a sharper photo, or fix fields in the form; the parser is `js/fdparse.js` (test with `tests/fdparse.test.js`, `tests/fdocr.test.js`).

## Import puts rows in the wrong class
Look at the PDF text as the app sees it (`Core.pdfItemsToLines`). Section titles and headers (*Units / NAV*, *Principal / Maturity*) switch the class (`summarySection` in `js/core.js`); add a fixture and a test in `tests/holdingsummary.test.js` for a new layout. Every row's type can also be changed in the import preview.

## Reset the cache (keep your data)
`fp_cache_v1` (prices, NAVs, candles, news) is replaceable. In DevTools › Application › Local storage delete `fp_cache_v1` (and IndexedDB `b2_bars` for candles), then reload and refresh prices. Never delete `fp_state_v1` unless you have a backup.

## Google sign-in fails
The site's origin must be in the OAuth client's Authorized JavaScript origins; while in *Testing*, the Gmail must be a test user (see SETUP.md).
