# Quietmap v0.4
Independent, unofficial Soundmap companion. Not affiliated with Soundmap.

## Run on Daki
Node.js 18+, no dependencies. Keep the existing Git Deploy connection to main and startup command `node server.js`. PORT or SERVER_PORT selects the allocated port (default 3000). Use the public Daki URL rather than GitHub Pages for full functionality.

## Persistent server workspaces
The server stores separate anonymous workspaces as private JSON files with atomic replacement and revision conflict checks. A random HttpOnly, SameSite=Strict cookie identifies each browser. There is no account login, cross-device sync, or public user profile. No Soundmap credentials are required. Clearing cookies loses access to the workspace, so export backups first. Old local data can be explicitly migrated in settings; original local data is retained.

Set QUIETMAP_DATA_DIR to a durable writable directory outside the checkout that your Daki deployment does not wipe. Default: .quietmap-data inside the server user's home. Persistence across redeployments depends on Daki retaining this directory. Never commit data files to this public repository. Only explicitly listed static assets are served.

## Server-powered tools
- Artist solver: bundled 900-artist community dataset, clue history, next-guess ranking, manual stat corrections and popularity filtering. Snapshot data is not guaranteed current.
- Collection valuation: server calculates totals and rarity breakdowns; collection records and estimates are saved to server.
- Wishlist and price book: saved to server; price aggregation and standard-rarity price autofill happen on server.
- Trade calculator and collection checklist: server-side calculations.
- Backup and restore: export/import private workspace data.
- Screenshot reader: experimental client-side OCR, with manually confirmed feedback. The screenshot is not sent to the Quietmap server.
- Epic and ownership searches: shared authorized snapshot endpoints or local file import. Soundmap.lol is an external reference. No live Soundmap data is currently connected.

## API
GET /api/health — backend status.
GET /api/artists — read-only community artist search.
GET /api/workspace — initialize/read private workspace.
POST /api/workspace — validated record replacement using current revision.
POST /api/solve — artist clue solving.
POST /api/trade — trade math.
GET /api/price-book — private aggregated price records.
POST /api/apply-prices — apply eligible price estimates.
POST /api/checklist — compare track list with private collection.
GET /api/owners and /api/epics — authorized opt-in snapshots only.

## Optional shared snapshots
Set QUIETMAP_OWNER_FILE or QUIETMAP_EPIC_FILE to a server-side JSON file outside the public web root and restart. File shape: {publicationAuthorized: true, source, updatedAt, records}. Each record must include publicShare: true, artist, song, owner (public display name), rarity, and number for epics. Only publish records with explicit permission. No private identifiers, locations or private collections. Unconfigured endpoints return 503; no fabricated results or live feed.

## Upstream
Artist data from https://github.com/smartistguesser/soundmap-artist-guesser, MIT license in LICENSE-artist-data.txt. Original data blob 4b15da41e7b47ba9f600bdf2e4fa62eaf064bfd2. Alternative solver reference: https://github.com/CATninja58/SoundmapSolver. No official public Soundmap developer credential has been verified, and unauthorized automated data access is not supported. Discord bot deferred.

## Verification
Syntax and pure solver, trade, valuation, price and checklist tests passed in a JavaScript harness. Workspace isolation and revision checks passed against simulated filesystem storage. Daki's actual public URL, proxy behavior and persistence still need live testing. Open the Daki site, check the connection in Data & settings, save a test song, reload, and verify it remains.
