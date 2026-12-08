# Setup

## Run locally
The app is static. Service workers do not run from `file:` URLs, so use any static HTTP server from the repo root:
```sh
python3 -m http.server 8080      # or: npx serve .
# open http://localhost:8080/
```
`localhost` counts as a secure origin, so the service worker, WebCrypto and WebAuthn work. Google sign-in works only from an origin listed on the OAuth client.

## Deploy to GitHub Pages
1. Push the repo root to the `main` branch of a Pages repository (here `hellorajiv1008/hellorajiv1008.github.io`, served at the site root `/`). `.nojekyll` keeps Pages from processing files.
2. All paths are relative (`./`, `sw.js` scope `./`, manifest `start_url ./?source=pwa`), so the app works at a root (`user.github.io/`) or a sub-path (`user.github.io/repo/`).
3. Bump the version (`APP_VERSION`, `sw.js` `VERSION`, `version.json`) so installed apps update; check `https://<site>/version.json` after Pages finishes.

## Google OAuth (optional sync)
- `js/config.js` holds the public **web** client ID (`GOOGLE_CLIENT_ID`); it is not a secret. Leave it `''` to run local-only.
- In Google Cloud Console › Credentials › that OAuth client › **Authorized JavaScript origins**, list every origin that runs the app, without a path, e.g. `https://hellorajiv1008.github.io`, `https://brassberrynine.github.io`, `http://localhost:8080`.
- While the consent screen is in *Testing*, only Gmail addresses added as test users can sign in.
- Scopes: `openid email profile`, `drive.appdata`; `gmail.send` only when the user emails the Recovery Key.

## Relay (optional)
Deploy `relay/worker.js` on Cloudflare Workers (free plan; `relay/wrangler.toml`). Set `RELAY_TOKEN` (secret), `ALLOWED_ORIGINS` (comma list of origins, include this site), optionally `BREEZE_SECRET` / `BREEZE_APP_KEY`. Paste the worker URL and token in the app: Settings › Prices, data & reminders › API keys & live data.
