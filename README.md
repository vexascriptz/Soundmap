# Quietmap v0.2
Independent, unofficial Soundmap companion. Not affiliated with Soundmap.

## Run
Node.js 18+, no dependencies. Run `npm start` (or `node server.js`).
Set PORT to the allocated host port; SERVER_PORT is also supported. Default: 3000.

## Daki
Use a separate Node.js server/split, leaving existing projects alone. Connect this repository's main branch using Git Deploy. Startup: node server.js. Enable automatic deployment/restart only on the Quietmap split. No credentials required for the current release.

## GitHub Pages
Settings > Pages > Deploy from a branch > main > / (root). The frontend and bundled artist dataset work without a backend.

## Tools
- Artist guesser: 900 bundled community records, six categories, multiple guess history, undo, next-guess ranking, optional popularity ignore and replacement JSON dataset. Enter current game stats if the guessed artist's displayed stats are stale. Numeric close thresholds follow community documentation (5 years, 50 rank positions).
- Collection valuation: per-item estimates, missing-price defaults by rarity, local persistence and JSON import/export.
- Trade calculator and wishlist.
- Epic finder: permitted JSON snapshot search by artist, title, number and owner; external Soundmap.lol link.
- Song finder: search permitted imported ownership records locally. No live all-player ownership index.

## Quietmap API (Node server only)
- GET /api/health — service and dataset status.
- GET /api/artists?q=...&genre=... — up to 100 matching artist records, plus total.
- GET /artists.json — bundled dataset.
Other /api/ routes return 503 until an authorized integration exists.

## Upstream data and limits
Artist data: https://github.com/smartistguesser/soundmap-artist-guesser, original data blob 4b15da41e7b47ba9f600bdf2e4fa62eaf064bfd2, MIT license retained in LICENSE-artist-data.txt. Data is a community snapshot, not a guaranteed current list.
Alternative community solver: https://github.com/CATninja58/SoundmapSolver (reference only; no code copied).
Soundmap's public terms prohibit unauthorized automated collection: https://soundmap.gg/terms-of-service. There is no verified public developer API credential in this release. A historical unofficial wrapper is archived, and live data access requires permission and a supported source. Never add app credentials to the repository. No Discord bot is included.

## Checks
The inline JavaScript and Node server were syntax-checked. Browser interaction and Daki deployment still require end-to-end testing. Verify the artist dataset loads, submit a guess, undo it, add and edit a collection item, refresh, and visit /api/health on the Node host.
