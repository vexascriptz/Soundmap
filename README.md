# Quietmap 0.6
Unofficial fan tools, not affiliated with Soundmap.

## Deployment
Keep the existing Daki Git Deploy connection to main and startup command `node server.js`. Node 18+; no dependencies. Use Daki's public URL. PORT or SERVER_PORT selects the port (default 3000). No Discord bot.

## Four tools
- Artist Guesser: 900 bundled community artist records, automatic validated upstream refresh every six hours (opt out with QUIETMAP_ARTIST_REFRESH=off), live server search, six tappable clue tiles, rank arrows, next-guess suggestions, history and undo. Popularity down means a larger rank number, unlike debut year. Optional screenshot OCR is local and experimental; colors and arrows need manual confirmation.
- Collection Value: type a username; the server looks up and estimates the indexed collection. Missing prices and incomplete collections are explicitly identified.
- Song Finder: search shared song ownership records, with optional filters.
- Epic Finder: search numbered records, with optional filters. External Soundmap.lol link remains available.

The previous trade calculator, wishlist, personal price book and collection checker are removed from navigation and public API. Old private server files are not deleted.

## Automatic catalog source
There is no verified official public Soundmap developer API. The archived unofficial wrapper is not a configured or verified integration. The catalog server accepts an authorized opt-in source instead, and refreshes automatically. No user needs to import a file or provide Soundmap credentials in the UI.

Set ONE source on the dedicated Daki server:
- QUIETMAP_CATALOG_URL: HTTPS endpoint of a provider that explicitly permits this use. Optional QUIETMAP_CATALOG_TOKEN in server environment, never GitHub. Refreshes every five minutes, no redirects.
- QUIETMAP_CATALOG_FILE: path to authorized JSON snapshot outside public web root; changes checked every 15 seconds. QUIETMAP_OWNER_FILE is accepted as a legacy alias.
- Optional QUIETMAP_EPIC_FILE for separately authorized epic data.

Schema:
```json
{"publicationAuthorized":true,"source":"Authorized provider","updatedAt":"2026-12-08","completeCollections":["example"],"records":[{"publicShare":true,"owner":"example","artist":"Example artist","song":"Example song","rarity":"Rare","price":400}]}
```
Example values are fictional. Include only records whose publication has been authorized. price is an optional nonnegative integer estimated in-game coins, number is an optional positive integer for numbered epics. completeCollections must include only usernames whose entire collection is actually represented. No private identifiers, location data, credentials or private collections. No feed means unavailable, not zero value. Do not configure unauthorized scraping or app-token extraction.

## v0.6 additions
The artist source uses the MIT-licensed smartistguesser dataset, fetched from its public GitHub repository. The bundled copy remains usable when refresh fails. Separate artists with identical names are preserved; the solver suggests which conflicting clue to check rather than quietly ignoring it.

Optional independently authorized feeds: QUIETMAP_EPIC_URL / QUIETMAP_EPIC_TOKEN or QUIETMAP_EPIC_FILE, and QUIETMAP_PRICE_URL / QUIETMAP_PRICE_TOKEN or QUIETMAP_PRICE_FILE. Pricing feed shape: {publicationAuthorized:true, source, updatedAt, observations:[{id,artist,song,rarity,edition,number,price}]}. IDs identify distinct completed trades (not user accounts). Number is required for Epic/Lyrics matching; edition must match exactly. At least three distinct observations are required per item to estimate missing prices using their median. Existing provider item prices take precedence. A missing price remains unknown.

Soundmap.lol remains a clearly labeled external epic index, not an integrated provider. No undisclosed endpoints, account credentials, or automated scraping are used. Official support is support@soundmap.gg. Obtain explicit data-use permission before configuring any collection, ownership, epic or pricing feed.

## API
GET /api/health, /api/artists?q=, /api/valuation?username=, /api/owners?q=, /api/epics?q=; POST /api/solve with rounds and ignorePop. Search uses 50 results per page. No workspace login or manual setup in the UI.

## Sources and credits
Artist dataset reused from https://github.com/smartistguesser/soundmap-artist-guesser (MIT license in LICENSE-artist-data.txt; upstream data blob 4b15da41e7b47ba9f600bdf2e4fa62eaf064bfd2). Alternative solver reference https://github.com/CATninja58/SoundmapSolver. Historical unofficial API reference https://github.com/0xE666/Soundmap-API (archived). Soundmap tools https://soundmap.tools/ has shut down; community epic index https://soundmap.lol/. Interface takes inspiration from Soundmap's native feedback tiles and focused progressive disclosure, with Quietmap artwork and unofficial branding.

## Checks
JavaScript syntax, static DOM references, solver exact match/genre normalization and authorized catalog valuation tested in a harness. Browser rendering, real Daki proxy, and external provider connection have not been verified. No live Soundmap feed is configured.

## GitHub Pages
The existing Pages frontend reaches Daki via the dedicated Quietmap Cloudflare HTTPS relay. Node still listens on the assigned Daki port. Do not change the startup command. After redeploy, /api/health should report version 0.6.0, artistData, and separate catalog/epics/prices status. Tests cover syntax, duplicate-name preservation, exact clue matching, contradictory clue recovery, and pricing/ownership sample validation. External feeds and live deployment remain unverified.
