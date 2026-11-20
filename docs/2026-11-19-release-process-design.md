# Release process: stacked releases, maintenance breaks, patch notes

**Status:** draft 2026-11-19, provisional. Asked for by Mathew 2026-11-19: "start making patches without affecting the live build or ending runs accidentally ... stack updates and perform maintenance breaks or push updates at later hours ... proper version control".

## Borrowed from

Hearthstone and Fortnite collect changes on a development line, ship them together in a scheduled maintenance window with patch notes, and keep a separate path for urgent hotfixes. Players are told before the window starts; matches already running are allowed to finish.

## Where we are

- `main` is where work lands. `live` is what Cloudflare Pages serves. The board Worker runs one `SIM_VERSION`.
- `.github/workflows/promote-live.yml` exists but has never run: it waits for the repo variable `BOARD_LIVE` and the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The 2026-11-19 promotion was done by hand.
- As written, a push to `main` that leaves the sim alone fast-forwards `live` within a minute. That is the opposite of stacking.
- Runs already survive a release: each run stores its own sim version, checkpoints and finishes are never turned away for a version change, and a Pages update does not touch a tab that is already open. Only `/runs/start` sends a stale client a reload.

## The design

### 1. Nothing ships on push

A push to `main` runs the tests (`node --test`) and nothing else. `live` moves only in a release. Work stacks on `main` for as long as it likes.

### 2. The nightly release

The existing cron (04:00, 05:00 and 06:00 UTC, which is ET 00:00-02:00) becomes the release window for everything, not only sim changes. The first run in the window that finds `main` ahead of `live`:

1. runs the tests and `tools/sim-version.mjs --check`; a failure ships nothing and the run goes red;
2. turns maintenance on (section 4) for 15 minutes;
3. tags the release `r-YYYY-MM-DD` (and `sim-<version>` when the sim changed, as today) with that release's patch notes as the tag message;
4. deploys the Worker when `server/` or the sim changed;
5. fast-forwards `live`, which makes Pages ship the game;
6. turns maintenance off.

Later runs that night find `live` level with `main` and do nothing. Because the sim only ever changes at the ET rollover, everyone still dives the same game all day.

### 3. Release now (hotfix)

A manual "Run workflow" button in GitHub Actions with a `release_now` option runs the same steps outside the window. It refuses when the sim changed, since that would split the day between two games; a sim fix waits for the rollover. The existing `worker_only` option stays for a server-only fix.

### 4. Maintenance mode

- A one-row D1 table, `flags (key, value)`, holds `maintenance_until` (an ISO time, or nothing).
- `POST /admin/maintenance {until | null}`, behind the existing `ADMIN_TOKEN`, sets or clears it. The release workflow calls it, and so can Mathew with one command for an unscheduled break.
- While it is set and in the future, `POST /runs/start` answers `503 {maintenance: true, until}`. Checkpoints and finishes are untouched, so a dive already underway finishes and ranks.
- The client's DIVE button reads "LAB UNDER MAINTENANCE · BACK 00:15 ET" and stays disabled until that time, then asks again. Practice still works, since it never asks for a ticket.
- The flag expires on its own: if a release run dies halfway, the lab reopens at `until` rather than staying shut.

### 5. Patch notes

**Built 2026-11-19 (in game):** `src/patch-notes.js` holds the notes, newest first. Each entry has an id, a date, a title and two to six short lines in player words. A returning player (onboarded, with at least one run on file) sees the entries newer than the last one they saw, once, as a bulletin sheet on the home screen. A new player never sees it; their copy is marked as already seen. The settings sheet's "what's new" link shows the latest three again. `tests/patch-notes.test.js` keeps every entry short and free of emoji. Borrowed from Hearthstone and Vampire Survivors (provisional).

Each release adds one entry in the same commit as the code it describes and sets its date to the day it goes live. When the release workflow is built, it reads that entry for the tag message, so the notes live in one file instead of a separate `docs/patch-notes.md`.

**Open tabs pick up a release (built 2026-11-19).** A tab left open kept running old code, because a UI-only release never changes `SIM_VERSION`, so the `/runs/start` reload never fires. `src/update-check.js` notes the `/__build` stamp (`tools/stage_pages.mjs`) when the page boots. It asks again every 5 minutes and whenever the tab comes back into view. When the stamp changes, `main.js` reloads once, and only on the home screen with no sheet open. It never reloads in a dive, the briefing or the results. The reload then shows the new patch notes. Borrowed from web apps that refresh to a new deploy at a safe moment (provisional).

### 6. Rolling back

A `rollback_to: <tag>` input resets `live` to an earlier `r-` tag when that tag has the same sim as `live`. A rollback across a sim change waits for the next rollover, for the same reason as a hotfix.

### 7. Staging

The playtest tunnel to the local checkout stays the test build. A separate staging Worker and database (so test dives never touch real scores) is worth adding once others test too; it needs a second Worker and D1 database under Mathew's Cloudflare account, so it is not in this slice.

## What Mathew does (only he can)

1. Create a Cloudflare API token that can deploy Workers and edit D1, and add it to the GitHub repo as the secret `CLOUDFLARE_API_TOKEN`, with `CLOUDFLARE_ACCOUNT_ID` beside it.
2. Add `ADMIN_TOKEN` (the Worker's admin secret) and `BOARD_URL` as repo secrets, so the workflow can switch maintenance on and off.
3. Set the repo variable `BOARD_LIVE` to `true`.

Until then, the code can land and be tested, but nothing runs.

## Tests

- `tools/promote.mjs` decision: a push never ships; the window ships when `main` is ahead; release now refuses a sim change; rollback refuses a sim change.
- Worker: `/runs/start` returns the maintenance answer while the flag is in the future and a ticket once it has passed; checkpoint and finish ignore it; the admin route needs the token.
- Client: a maintenance answer shows the notice with the time and leaves the attempt unspent.
