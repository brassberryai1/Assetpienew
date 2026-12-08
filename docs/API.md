# External data sources and APIs

All of these are called **from the browser**. Cross-origin requests are never cached by the service worker. Requests are queued and rate-limited in `js/net.js` (lanes: `relay` 18/min, `relay2` 10/min, `rss` 8/min, `custom` and `direct` 120/min; a 429 or "too many requests" puts the host on a 60 s cool-down).

## Prices and market data
| Source | Used for | Notes |
|---|---|---|
| Yahoo Finance (`query1/query2.finance.yahoo.com`) | quotes, charts (Nifty 50 hero chart, candles), symbol search | via public CORS relays or your relay `/proxy` |
| NSE India (`www.nseindia.com/api/...`) | quotes, indices, corporate events, FII data | needs a cookie warm-up → relay `/nse/quote` or `/proxy` |
| BSE India (`api.bseindia.com`) | quotes by BSE code | needs a Referer → relay `/bse/quote` |
| ICICI Breeze (`api.icicidirect.com/breezeapi/api/v1/`) | live quotes with your own API key | relay `/breeze/session`, `/breeze/quotes`; checksum signed on the phone |
| NCDEX, IBJA (`ibjarates.com`), MCX | commodity ticker (pepper, gold, silver) | via relay `/proxy` |
| Screener.in, TradingView | links / fundamentals pages | links only |

## Mutual funds
| Source | Used for |
|---|---|
| `data/mf-schemes.json` (bundled AMFI NAVAll list) | offline scheme search by name / code / ISIN (`js/mflist.js`) |
| mfapi.in (`api.mfapi.in/mf/search`, `/mf/<code>`) | scheme search fallback, NAV history |
| AMFI (`www.amfiindia.com`, `portal.amfiindia.com` NAVAll.txt) | same-night NAVs when mfapi is a day behind (relay `/proxy`) |

## News
Google News RSS (`news.google.com`) via rss2json / relays.

## Relay worker (`relay/worker.js`, optional, Cloudflare free plan)
| Endpoint | What |
|---|---|
| `GET /` , `/health` | health check |
| `/breeze/session`, `/breeze/quotes` | ICICI Breeze customer details and quotes |
| `GET /nse/quote` | NSE with cookie warm-up |
| `GET /bse/quote` | BSE with Referer |
| `GET /proxy?url=` | allow-listed hosts only: NSE, BSE, Yahoo, NCDEX, IBJA, AMFI |

Every call needs the `X-Relay-Token` header (env `RELAY_TOKEN`) and an `Origin` listed in `ALLOWED_ORIGINS`. Nothing is logged or stored.

## Google
| API | Scope | Used for |
|---|---|---|
| Google Identity Services (`accounts.google.com`) | token model | sign-in (`GOOGLE_CLIENT_ID` in `js/config.js`) |
| OpenID userinfo | `openid email profile` | which Gmail account signed in |
| Drive v3 (`www.googleapis.com/drive`) | `drive.appdata` | encrypted sync file in the hidden app folder |
| Gmail send (`gmail.googleapis.com`) | `gmail.send` (asked only on that tap) | optional: email the Recovery Key to your own Gmail |

Dropbox (optional backup, `api.dropboxapi.com`, PKCE) stores encrypted backups in the app's own Dropbox folder.
