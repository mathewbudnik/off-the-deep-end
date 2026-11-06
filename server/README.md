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

## Going live (Mathew, once)

`.github/workflows/promote-live.yml` moves `main` to `live`: at once when the sim is unchanged, at the ET rollover (with a Worker
deploy and a `sim-<version>` tag) when it changed. Before it can run:

1. Create the `live` branch from `main` and push it: `git push origin main:live`.
2. In Cloudflare Pages, set the production branch to `live`.
3. Add the repo secrets `CLOUDFLARE_API_TOKEN` (Workers deploy permission) and `CLOUDFLARE_ACCOUNT_ID`, plus `BOARD_URL` and
   `ADMIN_TOKEN` for the nightly verifier (`verify-board.yml`).
4. Finish the one-time setup above, deploy the Worker once by hand (`npx wrangler deploy --var SIM_VERSION:$(node ../tools/sim-version.mjs)`
   from `server/`) and tag that commit `sim-<version>`.
5. Set `ORIGIN` in `wrangler.toml` to the Pages origin, and `BOARD_URL` in `src/board-config.js` to the Worker URL. While
   `BOARD_URL` is empty the game makes no board calls.
