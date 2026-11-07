# Daily Board Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One ranked run per account per day on a shared seed, with a percentile on every result, a public board, and forged runs kept off it.

**Architecture:**
- **Client.** The game's sim moves onto its own deterministic math, so a recorded input log replays bit-identically in any engine. The client records that log, rolls the day over at midnight US Eastern, and talks to a small Cloudflare Worker (API) backed by D1 (SQLite).
- **Server.** The Worker issues run tickets, takes checkpoints and finishes, runs cheap checks and answers rank queries.
- **Nightly.** A GitHub Action replays each closed day's top 50 in Node on that day's exact sim commit, then posts verdicts back.
- **Deploys.** Pages moves to a `live` branch, which a workflow advances. Non-sim changes go live at once; sim changes wait for midnight ET.

**Tech Stack:**
- Game and tests: plain ES modules, Node 24 (`node --test`, `node:sqlite` in tests). No new runtime dependencies in the game.
- Backend: Cloudflare Workers, D1, `wrangler` (CI only, via `npx`).
- CI: GitHub Actions on `mathewbudnik/off-the-deep-end`.

**Spec:** `docs/2026-11-05-daily-board-design.md`

**One change from the spec (builder's call, §10):** the nightly replay runs in a GitHub Action, not a Worker. Node has no CPU cap, and the Action can check out each day's sim commit. So the Worker never stores old sim builds, and the $5 Workers Paid plan isn't needed for replays. Free plans cover launch.

## Global Constraints

- **Determinism:** randomness only through `rngFor` (and `mulberry`/`hash` from `src/rng.js`). After Task 2, sim files call no `Math.sin`, `Math.cos`, `Math.tan`, `Math.atan2`, `Math.hypot`, `Math.pow`, `Math.exp`, `Math.log` or `**` on non-integer exponents.
- **Never loosen a balance bound.** `node --test` passes, and `node tools/verify_build.mjs` prints "ALL GATES PASSED" after every task.
- **House rules:** no emoji in game text, no hints on cards, no best-pick advice. Gemini owns `assets/`. Commit only your own files. Never stash, reset or switch branches. Never merge to `main` without Mathew's yes.
- **Rollover:** midnight in `America/New_York` (follows US daylight saving). The server's clock decides the day of a ticket.
- **Ranking:**
  - Lab depth, then time alive.
  - At 6/6, a boss kill beats a boss death, and among killers who filed the report, the faster clear ranks higher.
  - Any endless depth (+1 and up) beats 6/6.
- **One sim version per day:** sim changes ship only at rollover. Visuals and UI ship any time.
- **Guests:** they never enter the board. They see "would have placed". A guest who already played today ranks from tomorrow.
- **Starting uses the run:** a ticket is issued at DIVE. An unfinished run ranks at its last checkpoint.
- **Copy (exact):**
  - `Top 18% today · #412 of 2,290 so far`
  - `Would have placed top 22% today. Claim a name to rank tomorrow.`
  - `rank unavailable`
  - `this run couldn't be verified`
- **Usernames:** `^[A-Za-z0-9_]{3,16}$`, unique case-insensitively, plus a slur blocklist. There is no rename in this build.
- **Rejected runs:**
  - they drop off the board, with no bans;
  - until the browser replay proof passes (`REPLAY_PROVEN` false), a mismatch marks a run `review`, never `rejected`.

## Review Focus

1. **A run ticketed at 23:59 ET that finishes after midnight** belongs to its ticket's day and ranks there. Test in Task 9.
2. **A connection drop mid-run:** checkpoints that fail are queued and resent with the next call, and the run still finishes and ranks. Test in Task 13.
3. **Two tabs diving at once:** only one ticket per account and day. The other tab plays unranked. Test in Task 9.
4. **"Mat" and "mat":** the second claim is refused. Test in Task 8.
5. **A run with a pick, reel, reroll and endless reward on the same frame as a death** replays to the same result. Test in Task 3.

## File structure

| File | Responsibility |
|---|---|
| `src/dmath.js` | Deterministic `sin`, `cos`, `atan2`, `hypot`, `pow` built from exact ops |
| `tools/sim-graph.mjs` | `simFiles(root)`: every module reachable from `src/game.js` (the sim) |
| `tools/sim-version.mjs`, `src/sim-version.js` | The sim's content hash; the generated constant |
| `src/runlog.js` | Record a game's calls, replay a log, encode/decode, state hash |
| `src/clock.js` | ET day key and time to rollover |
| `src/rank.js` | Rank key and comparison, shared by client and server |
| `src/board.js` | Client API: account, tickets, checkpoints, rank, board, search; offline-safe |
| `src/ui/claim.js`, `src/ui/board.js` | Claim-a-name sheet; board page |
| `server/wrangler.toml`, `server/schema.sql`, `server/src/*.js` | Worker routes, checks, accounts |
| `tools/replay.mjs`, `tools/verify-board.mjs` | Replay a log in Node; the nightly verifier |
| `.github/workflows/promote-live.yml`, `.github/workflows/verify-board.yml` | Advance `live`; nightly verify |
| `tests/server/d1-shim.js` | D1's `prepare().bind().first()/all()/run()` over `node:sqlite`, for tests |

---

## Phase 1: deterministic sim and run logs (client only, shippable alone)

### Task 1: Deterministic math

**Files:**
- Create: `src/dmath.js`
- Test: `tests/dmath.test.js`

**Interfaces:**
- Produces: `sin(x)`, `cos(x)`, `atan2(y, x)`, `hypot(x, y)`, `pow(b, e)`, all `number -> number`, from `src/dmath.js`.

- [ ] **Step 1: Write the failing tests**

```js
import * as M from "../src/dmath.js";
test("matches Math to 1e-15 relative over a grid", () => {
  for (let x = -50; x <= 50; x += 0.0137) {
    near(M.sin(x), Math.sin(x)); near(M.cos(x), Math.cos(x));
    near(M.atan2(x, 3.1 - x), Math.atan2(x, 3.1 - x));
    near(M.hypot(x, 2 * x + 1), Math.hypot(x, 2 * x + 1));
  }
  for (const [b, e] of [[2, 0.5], [2, 9.33], [1.4, 5], [1.12, 5], [2, -3.2], [0.5, 2]]) near(M.pow(b, e), Math.pow(b, e));
});
test("exact anchors", () => {
  assert.equal(M.sin(0), 0); assert.equal(M.cos(0), 1); assert.equal(M.atan2(0, 1), 0); assert.equal(M.atan2(1, 0), Math.PI / 2);
  assert.equal(M.hypot(3, 4), 5); assert.equal(M.pow(1.4, 5), 1.4 * 1.4 * 1.4 * 1.4 * 1.4); assert.equal(M.pow(2, 10), 1024);
});
test("uses only exact operations", () => {
  const src = fs.readFileSync("src/dmath.js", "utf8");
  assert.doesNotMatch(src, /Math\.(sin|cos|tan|atan2?|hypot|pow|exp|log|cbrt)\b|\*\*/);
});
```

(`near(a, b)` asserts `Math.abs(a - b) <= 1e-15 * Math.max(1, Math.abs(b))`.)

- [ ] **Step 2: Run the tests to verify they fail.** Run `node --test tests/dmath.test.js`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `src/dmath.js`.**
  - Port fdlibm's `__kernel_sin`, `__kernel_cos`, `__ieee754_rem_pio2` (the medium-range Cody-Waite path is enough, because the sim's angles stay under about 1e4) and `__ieee754_atan2`/`atan`, using `+ - * /`, `Math.sqrt`, `Math.floor` and `Math.abs` only.
  - `hypot(x, y) = Math.sqrt(x * x + y * y)`, because sim magnitudes never overflow.
  - `pow`:
    - a non-negative integer exponent uses repeated multiplication (left to right, matching the anchor test);
    - any other exponent uses `exp2(e * log2(b))`, with `exp2` and `log2` ported from fdlibm's `exp`/`log` kernels.
- [ ] **Step 4: Run the tests to verify they pass.** Run `node --test tests/dmath.test.js`. Expected: PASS.
- [ ] **Step 5: Commit.** `git add src/dmath.js tests/dmath.test.js && git commit -m "feat(sim): deterministic math module"`

### Task 2: Move the sim onto `dmath`

**Files:**
- Create: `tools/sim-graph.mjs`
- Modify: every file `simFiles()` returns that calls the banned functions. Today that's `src/world.js`, `combat.js`, `waves.js`, `bosses.js`, `challenges.js`, `elements.js`, `endless_boss_attacks.js`, `grates.js`, `lens.js`, `pods.js`, `props.js`, `shots.js`, `tentacles.js`, `warden.js`. `harness.js` counts too if the graph includes it.
- Test: `tests/sim-determinism.test.js`

**Interfaces:**
- Produces: `simFiles(root: string) -> string[]`, repo-relative and sorted. It follows static `import ... from "./x.js"` edges from `src/game.js`.

- [ ] **Step 1: Write the failing test.** `test("sim files use dmath, not Math trig/pow")` iterates `simFiles(".")` and asserts each file's source does not match `/Math\.(sin|cos|tan|atan2|hypot|pow|exp|log)\(/`. Also assert `simFiles(".")` includes `src/world.js` and excludes `src/main.js` and anything under `src/render/` or `src/ui/`. If the graph pulls in render or UI, stop and report it, because it means the sim imports a renderer.
- [ ] **Step 2: Run it to verify it fails.** Run `node --test tests/sim-determinism.test.js`. Expected: FAIL, listing the files above.
- [ ] **Step 3: Replace calls.** In each failing file, `import * as M from "./dmath.js"` and swap `Math.sin(` for `M.sin(` (and the same for the others). Leave `Math.sqrt`, `floor`, `abs`, `min`, `max`, `round` and `imul` alone.
- [ ] **Step 4: Run the full gates.**
  - Run `node --test` and `node tools/verify_build.mjs`. Expected: all pass and "ALL GATES PASSED".
  - The benchmark kill total may move by noise. Record before and after in the `src/waves.js` balance ledger. If a bound fails, stop and report it, and don't retune inside this task.
- [ ] **Step 5: Commit.** `git commit -m "refactor(sim): every sim file uses dmath"`

### Task 3: Run log: record, replay, encode

**Files:**
- Create: `src/runlog.js`
- Modify: `src/game.js` (an option `firstMeet` in `createGame`'s third argument overrides the history-derived value)
- Test: `tests/runlog.test.js`

**Interfaces:**
- Consumes: `createGame(key, storage, { rngSeed?, firstMeet? })`.
- Produces:
  - `recordGame(game, { simVersion }) -> { log(): RunLog }`. It wraps `dive`, `release`, `takePick`, `reroll`, `takeReel`, `chooseEndless`, `takeReward` and `step` in place, and appends an entry before each call runs.
  - `RunLog = { v: 1, key: string, simVersion: string, firstMeet: boolean, entries: Entry[] }`, where `Entry = ["s", dt, mx, my, dash] | ["s", dt, null]` (a dying step) or `["a", method, arg]`.
  - `replayLog(log, { untilEntry? }) -> { game, result, hashes: string[] }`, where `hashes` holds one `stateHash` per floor change.
  - `stateHash(world) -> string`: the hex `hash()` of player x/y/hp, enemy ids/x/y/hp, `t` and `kills`.
  - `encodeLog(log) -> Uint8Array` and `decodeLog(bytes) -> RunLog`. Encoding is JSON, then run-length on consecutive identical step tails (`mx, my, dash`), with dt kept as an exact float64. Compression is left to the transport.

- [ ] **Step 1: Write the failing tests.**
  - `test("a recorded bot run replays to the same result")`:
    - drive a synergy-strategy bot (copy the loop from `src/harness.js simulateRun`) through a recorder on `2026-10-05` until `result`;
    - `const r = replayLog(rec.log())`;
    - `assert.deepEqual(r.result, game.result)`.
  - `test("picks, reels, rerolls, rewards and dying steps are all replayed")`: assert the log contains at least one each of `["a","takePick"]`, `["a","takeReel"]`, `["a","reroll"]`, `["a","chooseEndless"]` and `["s", x, null]`. Pick a day where the bot reaches endless; seed 1 days 1–10 include several.
  - `test("encode/decode round-trips exactly")`: `assert.deepEqual(decodeLog(encodeLog(log)), log)`.
  - `test("a varying dt replays exactly")`:
    - record a run with `dt = 1/60 + (i % 7) * 1e-4` per step;
    - replay it;
    - the result and the final `stateHash` are equal.
  - `test("untilEntry stops at a checkpoint")`: replaying to the entry index of the 3rd floor change gives `game.world.tier === 3`.
  - Also record `encodeLog(log).length` for the 10-minute endless run, and assert it's below whatever you measure plus 50%, as a size regression ceiling.
- [ ] **Step 2: Run them to verify they fail.** Run `node --test tests/runlog.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement `src/runlog.js`**, and the `firstMeet` option in `src/game.js` (`opts.firstMeet ?? derived`). The replay storage is `createStorage()` in memory, with `firstMeet` passed from the log.
- [ ] **Step 4: Run them to verify they pass**, then run `node --test`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(board): record and replay run logs"`

### Task 4: Sim version and the cross-browser replay proof

**Files:**
- Create: `tools/sim-version.mjs`, `src/sim-version.js` (generated), `tools/replay.mjs`, `tools/replay-proof.html`
- Modify: `src/main.js` (in `?sim` only: a "download run log" key, `L`, saves `encodeLog` of the current run)
- Test: `tests/sim-version.test.js`

**Interfaces:**
- Consumes: `simFiles`, `recordGame`, `replayLog`, `encodeLog`, `decodeLog`.
- Produces:
  - `computeSimVersion(root) -> string`: the first 12 hex characters of `hash()` over the concatenated sources of `simFiles(root)`, in order, with `src/sim-version.js` excluded.
  - `node tools/sim-version.mjs --write` rewrites `export const SIM_VERSION = "…";`.
  - `node tools/replay.mjs <log file>` prints `{ result, hashes }` as JSON.

- [ ] **Step 1: Write the failing test.** `test("SIM_VERSION matches the sim sources")` asserts `SIM_VERSION === computeSimVersion(".")`. The failure message tells you to run `node tools/sim-version.mjs --write`.
- [ ] **Step 2: Run it to verify it fails.** Expected: FAIL, module not found.
- [ ] **Step 3: Implement it.** Then write `tools/replay-proof.html`: given a log file (file input), it runs `replayLog` in the browser and prints the same JSON as `tools/replay.mjs`.
- [ ] **Step 4: Run the proof** (manual, recorded in the spec).
  - Record a run of at least 4 minutes with `?sim` in Safari and another in Chrome, and download both logs.
  - For each log, compare `node tools/replay.mjs` with `replay-proof.html` opened in the *other* browser.
  - Expected: identical JSON.
  - Write the outcome into `docs/2026-11-05-daily-board-design.md` §6 ("Replay proof: passed 2026-…, Safari 1x / Chrome 1xx / Node 24"). Until it's written there, `REPLAY_PROVEN` stays false (Task 12).
- [ ] **Step 5: Commit.** `git commit -m "feat(board): sim version stamp and replay proof"`

### Task 5: Midnight ET rollover

**Files:**
- Create: `src/clock.js`
- Modify:
  - `src/main.js:50`: `dayKey(new Date())` becomes `boardDayKey(new Date())`;
  - `src/journey.js`: `msUntilNextDay(now)` returns `msUntilRollover(now)`, and the comment changes from local to ET.
- Test: `tests/clock.test.js`

**Interfaces:**
- Produces: `BOARD_TZ = "America/New_York"`, `boardDayKey(date: Date) -> "YYYY-MM-DD"` and `msUntilRollover(date: Date) -> number`, all using `Intl.DateTimeFormat` with `timeZone: BOARD_TZ`.

- [ ] **Step 1: Write the failing tests.**

```js
assert.equal(boardDayKey(new Date("2026-11-05T04:59:59Z")), "2026-11-04"); // EST: midnight = 05:00Z
assert.equal(boardDayKey(new Date("2026-11-05T05:00:00Z")), "2026-11-05");
assert.equal(boardDayKey(new Date("2026-07-01T03:59:59Z")), "2026-06-30"); // EDT: midnight = 04:00Z
assert.equal(boardDayKey(new Date("2026-07-01T04:00:00Z")), "2026-07-01");
assert.equal(msUntilRollover(new Date("2026-03-08T05:00:00Z")), 23 * 3600e3); // spring forward: a 23 h day
assert.equal(msUntilRollover(new Date("2026-11-01T04:00:00Z")), 25 * 3600e3); // fall back: a 25 h day
assert.equal(msUntilRollover(new Date("2026-11-05T04:59:00Z")), 60e3);
```

- [ ] **Step 2: Run them to verify they fail.** Run `node --test tests/clock.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement it.**
  - Find the next midnight by reading the ET wall clock from `formatToParts` and stepping through UTC hours until the ET date changes, then refining to the minute and the second.
  - `streak`, `last28` and the storage keys need no change: they already treat keys as calendar strings.
- [ ] **Step 4: Run them to verify they pass**, then run `node --test` and `node tools/verify_build.mjs`. Expected: PASS and "ALL GATES PASSED".
- [ ] **Step 5: Commit.** `git commit -m "feat(board): the day rolls over at midnight US Eastern"`

### Task 6: Rank key

**Files:**
- Create: `src/rank.js`
- Test: `tests/rank.test.js`

**Interfaces:**
- Produces:
  - `rankOf({ tier, killed, timeAlive, clearTime }) -> [tier, killedFlag, tiebreak]`:
    - tier < 6, or 6 and not killed: `[tier, 0, timeAlive]`;
    - 6 and killed (filed the report): `[6, 1, -clearTime]`;
    - tier ≥ 7: `[tier, 1, timeAlive]`.
  - `compareRank(a, b) -> number`, negative when `a` ranks higher.
  - `rankOfResult(result)`, where `tier` is `result.endless?.tier ?? result.tierReached`, `killed` is `result.clearTime != null` and `timeAlive` is `result.stats.time`.

- [ ] **Step 1: Write the failing tests**, one per Global Constraints ranking line:
  - a 6/6 kill at 200 s beats a 6/6 death at 400 s;
  - a 6/6 kill at 180 s beats one at 200 s;
  - +1 at 210 s beats a 6/6 kill at 150 s;
  - 4/6 at 90 s beats 4/6 at 80 s;
  - +18 at 500 s loses to +20 at 450 s.
- [ ] **Step 2: Run them to verify they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them to verify they pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(board): rank key"`

---

## Phase 2: the Worker and D1

### Task 7: Worker scaffold, schema and the test shim

**Files:**
- Create:
  - `server/wrangler.toml`: name `daily-lab-board`; D1 binding `DB`; vars `REPLAY_PROVEN = "false"`; secret `ADMIN_TOKEN`;
  - `server/schema.sql`;
  - `server/src/index.js`;
  - `tests/server/d1-shim.js`.
- Test: `tests/server/schema.test.js`

**Interfaces:**
- Produces:
  - `export default { fetch(request, env) }`, which routes to handlers;
  - `handle(request, env, now = new Date()) -> Response`, exported for tests;
  - `d1(dbPath = ":memory:") -> env.DB-like` (`prepare(sql).bind(...).first()/all()/run()`, plus `batch`), applying `server/schema.sql`.
- Schema:
  - `accounts(id TEXT PK, username TEXT, username_lc TEXT UNIQUE, key_hash TEXT, created_at INT)`;
  - `days(day TEXT PK, sim_version TEXT, closed INT DEFAULT 0)`;
  - `runs(id TEXT PK, account_id TEXT, day TEXT, sim_version TEXT, ticket_at INT, finished_at INT, status TEXT, tier INT, killed INT, tiebreak REAL, time_alive REAL, clear_time REAL, kills INT, build TEXT, UNIQUE(account_id, day))`;
  - `run_chunks(run_id TEXT, seq INT, data BLOB, PRIMARY KEY(run_id, seq))`;
  - index `runs(day, status, tier DESC, killed DESC, tiebreak DESC)`.
- Status values: `started | passed | verified | review | rejected | abandoned`.

- [ ] **Step 1: Write the failing test.** Creating the schema in `d1()` works; inserting two runs with the same `(account_id, day)` throws; `GET /health` returns `200 {"ok":true}`.
- [ ] **Step 2: Run it to verify it fails.**
- [ ] **Step 3: Implement it.** `index.js` has a minimal method+path router and JSON helpers, with CORS for the Pages origin (env var `ORIGIN`).
- [ ] **Step 4: Run it to verify it passes.**
- [ ] **Step 5: Commit.** `git commit -m "feat(server): worker scaffold and schema"`

### Task 8: Accounts

**Files:**
- Create: `server/src/accounts.js`, `server/src/blocklist.js` (a lowercase substring list; seed it from a common open list and keep it short)
- Test: `tests/server/accounts.test.js`

**Interfaces:**
- Produces:
  - `POST /accounts {username, secret}` returns `201 {id, username}`, `409 {error:"taken"}` or `400 {error:"invalid"}`. `secret` is 32 random bytes as hex, created by the client. The server stores the SHA-256 hex of it (`crypto.subtle`).
  - `authed(request, env) -> account | null`, from `Authorization: Bearer <id>.<secret>`.
  - `validUsername(name) -> boolean`.

- [ ] **Step 1: Write the failing tests.**
  - `"Mat"` is accepted; then `"mat"` gets `409`.
  - `"ab"`, `"a b"`, a 17-character name and a blocklisted word get `400`.
  - `authed` returns the account for the right secret and `null` for a wrong one.
  - The secret is never stored in plain text: the `key_hash` column isn't equal to the secret.
- [ ] **Step 2: Run them to verify they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them to verify they pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(server): username accounts with a device secret"`

### Task 9: Tickets

**Files:**
- Create: `server/src/runs.js`
- Test: `tests/server/tickets.test.js`

**Interfaces:**
- Consumes: `authed`, `boardDayKey` (imported from `../../src/clock.js`) and the `days` table.
- Produces: `POST /runs/start {simVersion}` (authed) returns:
  - `201 {runId, day}`;
  - `409 {reload:true}` when `simVersion` isn't the day's `sim_version`;
  - `409 {practice:true}` when the account already has a run that day;
  - `401` without auth.
- The first ticket of a day with no `days` row inserts one with the current `env.SIM_VERSION` (set by the promote workflow in Task 14).

- [ ] **Step 1: Write the failing tests.**
  - A good ticket returns `201`, with `day === boardDayKey(now)`.
  - A second start for the same account and day returns `409 practice`.
  - Two concurrent starts give exactly one `201` (Review Focus 3).
  - A stale `simVersion` returns `409 reload`.
  - A ticket at `2026-11-06T04:59:30Z` gets day `2026-11-05`, and its finish at `05:03Z` still ranks on `2026-11-05` (Review Focus 1; assert after Task 11).
- [ ] **Step 2: Run them to verify they fail.**
- [ ] **Step 3: Implement it.** Rely on the UNIQUE constraint for the race.
- [ ] **Step 4: Run them to verify they pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(server): one ticket per account per day"`

### Task 10: Checkpoints, finish and cheap checks

**Files:**
- Create: `server/src/checks.js`
- Modify: `server/src/runs.js`
- Test: `tests/server/checks.test.js`, `tests/server/finish.test.js`

**Interfaces:**
- Consumes: `rankOf`, `getAugment` (from `../../src/augments.js`) and `TIER_SECONDS` (from `../../src/waves.js`).
- Produces:
  - `POST /runs/:id/checkpoint {seq, tier, killed, timeAlive, clearTime, build, chunk}` and `POST /runs/:id/finish {seq, result, chunk}`, both authed and owner only.
    - `chunk` is the base64 of `encodeLog` for the entries since the previous `seq`.
    - A repeated `seq` is ignored (idempotent).
    - Each call updates the run's rank columns from `rankOf`.
  - `checkRun(run, now) -> { ok: boolean, reason?: string }`:
    - time alive is no more than `(now - ticket_at)/1000 + 5`;
    - floor time: `timeAlive >= (Math.min(tier, 6) - 1) * TIER_SECONDS`, and in endless also `+ (tier - 7) * TIER_SECONDS`;
    - every build id exists with a level of 1–3, and the total levels are no more than the number of picks in `result.path` plus 1;
    - `run.sim_version` equals the day's version.

    The run's status becomes `passed`, or `rejected` with the reason.

- [ ] **Step 1: Write the failing tests.**
  - `test("every harness bot run passes checkRun")`: for 30 days × synergy, firstCard and random (`simulateRun`), build the finish payload from the result with `ticket_at = now - (session + 60) s`, and assert `ok`. This pins the time rules to the real sim.
  - Forged cases are rejected, each with its own reason:
    - time alive greater than wall time;
    - tier 20 at 100 s;
    - an unknown id;
    - a level of 4;
    - 15 augments at level 3 with 6 picks.
  - A repeated checkpoint `seq` doesn't duplicate a chunk.
- [ ] **Step 2: Run them to verify they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them to verify they pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(server): checkpoints, finish and cheap checks"`

### Task 11: Rank, board and search

**Files:**
- Create: `server/src/board.js`
- Test: `tests/server/board.test.js`

**Interfaces:**
- Produces:
  - `GET /days/:day/rank?tier&killed&tiebreak` returns `{percentile, position, total, top}`.
    - Counted runs are all statuses except `rejected` and `started` with no checkpoint.
    - `position` is 1 + the number of runs ranking strictly higher.
    - `percentile` is `ceil(position / total * 100)` (so the best run is "Top 1%").
    - `top` is `{username, tier, timeAlive, killed}` or null.
    - It works for guests (no auth).
  - `GET /days/:day/board?limit=50` returns rows of `{position, username, tier, killed, timeAlive, clearTime, build}`.
  - `GET /players?q=` returns up to 20 usernames that start with `q`, case-insensitive.
  - `GET /players/:name/days/:day` returns that player's row or 404.

- [ ] **Step 1: Write the failing tests.**
  - Seed 10 runs; the rank of a key between #3 and #4 returns `position 4`, `total 10` and `percentile 40`.
  - A rejected run is invisible on the board and in the totals.
  - Search for `"ma"` finds `Mat` and `mara`.
  - Plus the Task 9 cross-midnight assertion.
- [ ] **Step 2: Run them to verify they fail.**
- [ ] **Step 3: Implement it.** The SQL orders by `tier DESC, killed DESC, tiebreak DESC`.
- [ ] **Step 4: Run them to verify they pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(server): rank, board and player search"`

### Task 12: Admin routes and the nightly verifier

**Files:**
- Create: `server/src/admin.js`, `tools/verify-board.mjs`, `.github/workflows/verify-board.yml`
- Test: `tests/server/admin.test.js`, `tests/verify-board.test.js`

**Interfaces:**
- Produces:
  - Admin routes, all requiring `Authorization: Bearer ${ADMIN_TOKEN}`:
    - `GET /admin/days/:day/top?n=50` returns `[{runId, simVersion, status, chunks: base64[]}]`;
    - `POST /admin/runs/:id/verdict {verdict: "verified" | "mismatch", detail}`. A mismatch sets `rejected` if `env.REPLAY_PROVEN === "true"`, else `review`.
    - `POST /admin/days/:day/close` marks any `started` or `passed` run without a finish as `abandoned` (ranked at its last checkpoint) and sets `days.closed = 1`.
    - `POST /admin/version {simVersion}` sets the live version for the current and future days. It's used by Task 14.
  - `verifyDay(day, { api, checkoutSim }) -> {verified, mismatched}`:
    - it closes the day, fetches the top 50, groups them by `simVersion`, and for each version calls `checkoutSim(version)` to get a module root;
    - it replays each run with that root's `replayLog`, up to its last chunk;
    - a finished run matches when `rankOf(result)` and its tier equal the stored ones; an abandoned run matches when the tier and time at its last checkpoint equal the replay's;
    - then it posts verdicts.
- The workflow runs `cron: "30 5 * * *"` (00:30 EST / 01:30 EDT, always after midnight ET) and on `workflow_dispatch`. It verifies the day before today's ET day. `checkoutSim` is `git worktree add` of the tag `sim-<version>` (Task 14). Secrets: `BOARD_URL`, `ADMIN_TOKEN`.

- [ ] **Step 1: Write the failing tests.**
  - `admin.test.js`: no token gives `401`; a mismatch with `REPLAY_PROVEN` false becomes `review`, and with true becomes `rejected`; close turns a checkpointed unfinished run into `abandoned`, which stays ranked.
  - `verify-board.test.js`, with a fake `api` and `checkoutSim` returning `"."`:
    - a truthful recorded bot run gets `verified`;
    - the same log with a finish claiming 2 more tiers gets `mismatch`;
    - an abandoned run replayed to its last chunk gets `verified`.
- [ ] **Step 2: Run them to verify they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them to verify they pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(board): admin routes and the nightly verifier"`

---

## Phase 3: the client, the screens and shipping

### Task 13: Client board API

**Files:**
- Create: `src/board.js`
- Test: `tests/board-client.test.js`

**Interfaces:**
- Consumes: the Worker routes above, `SIM_VERSION`, `encodeLog`, `rankOf` and `createStorage`'s backend for persistence (key `dailylab:account`).
- Produces: `createBoardClient({ base, fetch, store }) -> client`, where:
  - `client.account()` returns `{id, username} | null`;
  - `client.claim(username)` returns `{ok} | {error}`. It creates the secret with `crypto.getRandomValues`.
  - `client.startRun()` returns `{runId, day} | {practice:true} | {reload:true} | null` (null offline or as a guest);
  - `client.checkpoint(runId, cp, chunk)` and `client.finish(runId, result, chunk)` queue in `store` on failure, and resend the queue first on the next call;
  - `client.rank(key)` returns `{percentile, position, total, top} | null`;
  - `client.board(day)` and `client.search(q)`.
- Never throws: every network failure resolves to `null`.

- [ ] **Step 1: Write the failing tests**, with a fake `fetch`:
  - a guest's `startRun` returns null with no request sent;
  - a checkpoint during a fake outage is queued and is sent before the next checkpoint once fetch recovers, in `seq` order (Review Focus 2);
  - `rank` returns null when fetch rejects;
  - the claim stores the secret and later calls send `Bearer id.secret`.
- [ ] **Step 2: Run them to verify they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them to verify they pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(board): client API, offline-safe"`

### Task 14: Wire ranked runs into the game, and the deploy gate

**Files:**
- Modify: `src/main.js`
  - At DIVE, a claimed account calls `startRun()`:
    - `reload` reloads the page;
    - `practice` plays today's seed unranked on in-memory storage;
    - a ticket attaches `recordGame`.
  - Each floor change (`world.tier` increases) sends a checkpoint with the entries since the last one. `result` sends the finish.
- Create: `.github/workflows/promote-live.yml`
- Test: `tests/main-board.test.js` (extend the existing `main-feel` stub style), `tests/promote.test.js`

**Interfaces:**
- Consumes: `createBoardClient`, `recordGame`, `SIM_VERSION`, `boardDayKey` and `msUntilRollover`.
- Produces:
  - **The promote workflow.**
    - On push to `main` it runs `node tools/sim-version.mjs`. If `SIM_VERSION` equals the version on `live`, it fast-forwards `live` to `main` at once. Otherwise it leaves `live` alone.
    - A cron, `"0 4,5 * * *"`, has a step that continues only when the ET hour is 0. That step fast-forwards `live` to `main`, tags `sim-<SIM_VERSION>`, deploys the Worker (`npx wrangler deploy` with `SIM_VERSION`), and posts `/admin/version`.
    - Secrets: `CLOUDFLARE_API_TOKEN`, `ADMIN_TOKEN`, `BOARD_URL`.
  - **The decision function, for testing:** `promoteDecision({ simOnMain, simOnLive, etHour }) -> "now" | "wait" | "rollover"`, in `tools/promote.mjs`.
- **Manual step for Mathew:** in Cloudflare Pages, set the production branch to `live`.

- [ ] **Step 1: Write the failing tests.**
  - `promoteDecision` gives:
    - `"now"` when the sims are equal;
    - `"wait"` when they differ at ET hour 14;
    - `"rollover"` when they differ at ET hour 0.
  - `main-board.test.js`, with a stub game and client:
    - one checkpoint per floor change;
    - a finish once at result;
    - a `practice` answer runs with in-memory storage, so the local attempt is untouched;
    - a guest makes no ticket request.
- [ ] **Step 2: Run them to verify they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them to verify they pass**, then run `node --test` and `node tools/verify_build.mjs`.
- [ ] **Step 5: Commit.** `git commit -m "feat(board): ranked runs in the game; sim changes promote at rollover"`

### Task 15: Claim a name, the rank line and the board page

**Files:**
- Create: `src/ui/claim.js`, `src/ui/board.js`
- Modify: `src/ui/result.js`. The close step (`step("close")`, around line 307) gains the rank line under the sign-off. Also `src/ui/home.js` (a "board" link) and `src/main.js` (open the board page; offer the claim sheet on a guest's result).
- Test: `tests/ui-board.test.js` (the `El` DOM stub from `tests/boss-kill.test.js`)

**Interfaces:**
- Consumes: `client.rank`, `client.board`, `client.search` and `client.claim`.
- Produces:
  - `rankLine({ ranked, rank }) -> string`, with exact copy:
    - ranked: `Top ${p}% today · #${position} of ${total.toLocaleString("en-US")} so far`;
    - guest: `Would have placed top ${p}% today. Claim a name to rank tomorrow.`;
    - no rank: `rank unavailable`;
    - a rejected run's status: `this run couldn't be verified`.
  - `showResult(…, { rankLine })` appends the line with the top run as `#1 ${username} · ${depth} · ${time}` (using `depthOf` and `formatTime`).
  - `showClaim(root, onClaim)`: a username field with live validation (Task 8's rules) and the errors "taken" and "letters, digits and _ only, 3-16".
  - `showBoard(root, { rows, mine, onSearch })`: today's top 50, your own row pinned, and search.
- No emoji. Use the lab UI helpers in `src/ui/lab.js` (`h`, `ensureStyle`).

- [ ] **Step 1: Write the failing tests.**
  - `rankLine` returns each exact string above; for example, `{percentile:18, position:412, total:2290}` becomes `Top 18% today · #412 of 2,290 so far`.
  - The result's close step contains the line.
  - The board renders 3 seeded rows plus the pinned own row.
  - The claim sheet shows "taken" on `409`.
- [ ] **Step 2: Run them to verify they fail.**
- [ ] **Step 3: Implement it.** Check it in the browser (`http://localhost:8792/?sim&fresh`, against `wrangler dev` with `BOARD_URL` local) and screenshot the result and board to the side panel.
- [ ] **Step 4: Run the tests and gates.** Run `node --test` and `node tools/verify_build.mjs`.
- [ ] **Step 5: Commit.** `git commit -m "feat(board): claim a name, rank on the result, the board page"`

---

## Done when
- Every task's tests pass, `node --test` passes, and `node tools/verify_build.mjs` prints "ALL GATES PASSED".
- The replay proof (Task 4) is recorded in the spec. Until then, mismatches only mark runs `review`.
- Mathew has added the secrets and switched Pages to `live`. One full day has run end to end on `wrangler dev` or a staging Worker: claim, dive, checkpoints, finish, rank line, nightly verify.
- Nothing is merged to `main` without Mathew's yes.
