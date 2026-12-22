# Horus Heresy Reading Guide

The Horus Heresy, the Siege of Terra and the Scouring in reading order, with a verdict and score for every book, progress tracking and a Raven Guard path. Installs on a phone's home screen and works offline.

**Live:** https://horusheresyreadingguide.co.uk (the old https://cybersecdigestdaily.github.io/horusheresyreadingguide/ sends people there and carries their ticks over)

## Changing the site

1. Edit the files. The books are in `books.js`.
2. `node tools/release.mjs 4.0.1` stamps the new version everywhere, so phones pick it up, and refreshes the plain reading order in `index.html` for search engines.
3. Push to `main`. GitHub Pages publishes it and the live site follows about two minutes later.

| File | What it is |
| --- | --- |
| `books.js` | The books, verdicts, scores and the Raven Guard path |
| `index.html`, `app.css`, `app.js` | The page |
| `boot.js` | Runs first: saved theme, and the redirect from the old address |
| `sw.js`, `manifest.webmanifest` | Offline copy and home-screen install |
| `icons/`, `og.png` | Icon in every size and the share card. `tools/icon.py` draws the icon |
| `fonts/` | Barlow, self-hosted (SIL Open Font License) |
| `worker/` | The Cloudflare Worker: serves the site, passkey accounts and sync |

## How sync works

- Without an account, ticks stay in the browser.
- **Accounts are passkeys only.** No email or password. The server keeps each passkey's public key, the log's name, the ticks and hashed session tokens. Nothing else, and visits aren't logged.
- **One database per reader.** Each account is its own SQLite Durable Object, so one reader's data is never in the same place as another's. Delete my log wipes it.
- **The newest tick wins.** Every tick is stamped with the time it was made. Changes are sent straight away and pushed over a WebSocket to that reader's other open devices. Offline ticks wait on the device and go when it's back.
- **Lost every passkey?** There's no reset, by design. The backup link in Save & sync restores ticks into a new log.

Security notes: WebAuthn is checked in the Worker (challenge, origin, site id, signature, and use counter for single-device passkeys). Challenges are HMAC-signed, expire after 10 minutes and work once. Sessions are HttpOnly `__Host-` cookies. The API only answers requests from the site's own origin and is rate limited, new accounts are capped per day, and the Content Security Policy allows no inline or third-party scripts.

## The Worker

`horus-heresy-reading-guide` on Cloudflare, with horusheresyreadingguide.co.uk and www as custom domains. It fetches the site's files from GitHub Pages, so it only needs deploying when `worker/` changes:

```
cd worker && npx wrangler deploy
```

`CHALLENGE_KEY` is its one secret (any long random string; changing it only cancels sign-ins in progress).

It runs on Cloudflare's free plan, whose 100,000 requests a day are shared by every Worker on the account. A first visit uses about 15, and later visits are served from the phone's own copy.

## History

Until December 2026 this was a personal reading log on github.io that synced through ntfy.sh into `progress.json`. ntfy.sh stopped accepting posts from web pages, which broke it. That version is in the git history.

Unofficial fan project, not affiliated with Games Workshop.
