# Daily board Worker

Cloudflare Worker + D1 backend for the daily leaderboard. Plain ES modules, no npm dependencies; it imports the shared
sim code (`../../src/clock.js`, `rank.js`, ...) by relative path and wrangler bundles it.

## Tests

`node --test` from the repo root. `tests/server/d1-shim.js` wraps `node:sqlite` in D1's API (`prepare().bind().first/all/run`,
`batch`, `exec`) and applies `schema.sql`, so handlers run unchanged on Cloudflare. Route modules import `route`, `json` from `src/router.js` (never from `index.js`, which would create an import cycle) and are side-effect imported by `index.js`.

## One-time setup (Mathew runs these from `server/`)

    wrangler d1 create daily-lab-board        # paste the printed database_id into wrangler.toml
    wrangler d1 execute daily-lab-board --remote --file schema.sql
    wrangler secret put ADMIN_TOKEN
    # edit wrangler.toml: set ORIGIN to the Pages origin; SIM_VERSION is filled per deploy by the promote workflow

Nothing here deploys; deploying is a separate step.
