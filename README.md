# Quietmap
Independent, unofficial Soundmap companion. Not affiliated with Soundmap.

## Run
No dependencies. Node.js 18+.
`npm start` serves the site on PORT (or SERVER_PORT, otherwise 3000). GET /api/health reports the service status. No Soundmap credentials or live feed are configured.

## Daki
Use a separate Node.js server/split from your other projects. Connect this repository, main branch, via Git Deploy. Startup: node server.js. Set PORT to the allocated port if necessary. Enable automatic deploy/restart only for this dedicated split. Do not put credentials in GitHub or paste them into chat. Use the host's secret environment variables for future authorized integrations.

## GitHub Pages
Alternatively, enable Pages in repository Settings > Pages, deploy from branch main, root. All local tools work without a backend.

## Features
- Collection valuation (user-supplied estimates, JSON import/export and device storage)
- Wishlist and trade comparison
- Artist dataset import and filters
- Opt-in ownership records import and search
- Link to external Epic finder

The artist guesser links to https://github.com/smartistguesser/soundmap-artist-guesser (MIT). Its source and data are not bundled yet. Epic and owner results are not connected to live Soundmap data. No unauthorized scraping or access. No Discord bot or login is configured.

## Deployment checks
Open the site, add a collection item, refresh and verify persistence. Open /api/health on Node hosting. 
