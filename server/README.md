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

**Career columns (2026-11-10).** `schema.sql` has them for a new database. On a database created before that date, run once, before deploying a Worker with `src/career.js`:

    wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-10-career.sql

**Per-network cap (2026-11-11).** On a database created before that date, run once, before deploying a Worker with `NET_CAP` in `src/runs.js`:

    wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-11-net-cap.sql
    wrangler secret put IP_SALT     # any long random string; without it there is no cap

**Viral loop (2026-11-15/16).** On a database created before then, run each once, before deploying a Worker with these routes:

    wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-15-named.sql    # given names, POST /me/name
    wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-15-labs.sql     # friend labs
    wrangler d1 execute daily-lab-board --remote --file migrations/2026-11-16-counts.sql   # day counts, POST /counts

Read the counts (shares, link opens, first dives from a link, dives, next-day returns and the return rate, newest day first):

    curl "$BOARD_URL/admin/counts?days=14" -H "authorization: Bearer $ADMIN_TOKEN"

## Playtest deploy (live since 2026-11-10)

The board runs at `https://daily-lab-board.dailylab.workers.dev` (D1 `daily-lab-board`, `ADMIN_TOKEN` kept in `~/.daily-lab-admin-token`
on Mathew's Mac) and the game at `https://daily-lab.pages.dev`, both deployed by hand, not by the promote workflow below.

- **Game changed:** `node tools/stage_pages.mjs`, then from any folder outside the repo (wrangler 4.160 otherwise writes a
  `wrangler.jsonc` and a `package.json` dependency into the repo root):
  `npx wrangler pages deploy ~/daily-lab/.pages-dist --project-name daily-lab --branch main --commit-dirty=true`
- **Sim changed** (`node tools/sim-version.mjs` prints a new version): redeploy the Worker as well, from `server/`:
  `npx wrangler deploy --var SIM_VERSION:$(node ../tools/sim-version.mjs)`. Until then, games on the new sim are told to reload.
- **See the scores:** Cloudflare dashboard, Storage & Databases, D1, `daily-lab-board` (table viewer and SQL console), or
  `npx wrangler d1 execute daily-lab-board --remote --command "SELECT a.username, r.day, r.tier, r.killed, r.status FROM runs r JOIN accounts a ON a.id = r.account_id ORDER BY r.id DESC LIMIT 20"`

## Going live (Mathew, once)

**Auto-deploy status (2026-11-21):** the `live` branch, the Worker, the D1 migrations and `BOARD_URL` are in place, and the promote
workflow now also uploads the game to the direct-upload Pages project (step "Upload the game to Pages"). Left for Mathew: the
`CLOUDFLARE_API_TOKEN` (template "Edit Cloudflare Workers", plus Account > Cloudflare Pages > Edit and Account > D1 > Edit) and
`CLOUDFLARE_ACCOUNT_ID` secrets, `ADMIN_TOKEN` (`gh secret set ADMIN_TOKEN < ~/.daily-lab-admin-token`), then `BOARD_LIVE`.
`RELEASE` (src/release.js) stays false while friends playtest (step 6 is for the public release).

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
6. Set `RELEASE = true` in `src/release.js` (no Reset run button and no dev kit on the published link), and in the same commit drop
   the `trycloudflare` tunnel from `ORIGIN` above (`tests/release.test.js` refuses one without the other).
7. Set the repo variable `BOARD_LIVE` to `true` (Settings, Secrets and variables, Actions, Variables). Until then neither
   `promote-live.yml` nor `verify-board.yml` runs anything.
8. **The release clock (2026-11-22, launch plan L2).** GitHub never fired the workflows' own cron schedules, so the Worker's cron
   triggers start them (`src/cron.js`: promote at 15 past 04-07 UTC with `rollover`, the verifier at 06:40, the missed-rollover
   watch at 08:30). It needs a fine-grained GitHub token: repository `off-the-deep-end` only, permission **Actions: Read and write**,
   no other access. Store it on the Worker with `npx wrangler secret put GITHUB_TOKEN` from `server/`, then redeploy the Worker
   (run `promote-live` by hand with `worker_only` ticked). Without the secret the triggers do nothing (`no-token` in the Worker log).
   The token `daily-lab-rollover` was stored on 2026-12-12. Its form was prefilled to expire on **2027-03-12** (check the real date
   under GitHub Settings, Developer settings, Fine-grained tokens); renew it and put the new value before then, or the rollover stops.
   A missed rollover or a failed verifier opens a GitHub issue; GitHub emails the repo owner about new issues.
   To promote by hand inside the window: Actions, `promote-live`, Run workflow, tick `rollover`.

## Sim commits hold later pushes

`live` only ever fast-forwards to `main`. Once a commit that changes the sim (`node tools/sim-version.mjs` prints a new version) lands
on `main`, every later push waits with it for the next rollover (ET 00-02), UI and art changes included. To keep visual changes
flowing during the day, land sim commits on their own, close to midnight ET.

A server-only fix (anything under `server/`) can still go out the same day: run `promote-live` by hand (Actions, Run workflow) with
`worker_only` ticked. It deploys `main`'s `server/` on `live`'s sim, with `live`'s `SIM_VERSION`, and leaves `live` where it is.

## Resolving review runs

While `REPLAY_PROVEN` is unset, a run whose replay does not match is marked `review` (kept on the board, with the mismatch as
its reason) instead of `rejected`. List them with D1 (`wrangler d1 execute daily-lab-board --remote --command "SELECT id, day,
reason FROM runs WHERE status = 'review'"`), look at the run (its chunks are kept until it is resolved), then rule:

    curl -X POST "$BOARD_URL/admin/runs/<id>/verdict" -H "authorization: Bearer $ADMIN_TOKEN" \
      -H "content-type: application/json" -d '{"verdict": "reject", "detail": "why"}'     # or "verify"

`reject` takes the run off the board, `verify` keeps it; either way `detail` is stored as the reason and the run's chunks are
deleted. The nightly verifier never replays a run that is already `verified` or in `review`.
