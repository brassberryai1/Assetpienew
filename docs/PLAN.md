# Release plan

## Recent releases
| Version | Highlights |
|---|---|
| 2.9.0 | Optional account: Google sign-in, encrypted Drive sync, Recovery Key (the version hellorajiv1008.github.io ran until 4.02). |
| 2.13–2.21 | Persons › folders, broker statement imports, SGB / bond classes, Signals, MF star rating, offline MF list, collapsible folders. |
| 3.01–3.05 | Candlestick patterns, weekly screener, Downloads options, selective backup / restore and snapshots. |
| 3.13 | `js/app.js` split into `js/app/*.js` with on-demand loading (`lazy.js`). |
| 3.14–3.15 | Invested amount on top holdings, per-share day move, five theme kits, bundled fonts. |
| 4.01 | Eight 3.16 theme kits, carved title, Buy more / Sell with realised P&L, FD close early, grouped settings, compact list boxes, "new" dots. |
| **4.02** | Full app on hellorajiv1008.github.io; holdings summaries split into Stocks / MFs / SGBs / FDs; seven new themes; `docs/`; missing `tests/appsrc.js` restored. |

## Open items
- Relay `ALLOWED_ORIGINS` default does not list `https://hellorajiv1008.github.io`; add it in Cloudflare (or redeploy `relay/worker.js` with it) if this site uses your relay.
- Add `https://hellorajiv1008.github.io` to the OAuth client's Authorized JavaScript origins if it is not there yet (see SETUP.md).
- FD rows from a holdings summary are always added (not synced by source); duplicates are possible on re-import — check the FDs screen.
- Theme id `forest` is listed twice in `THEMES` (older light "Forest" and 3.16 dark "Forest Leaf"); `themeInfo()` returns the first, so Forest Leaf's dark flag / status-bar colour are not used. Give Forest Leaf its own id in a later release (needs a settings migration).
- Screenshots in CI: themes are checked by contrast tests only; visual checks are manual (headless Chromium).
