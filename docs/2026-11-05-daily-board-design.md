# The daily board: accounts, ranked runs and rank on the result screen

**Status:** design, waiting on Mathew's approval. Nothing is built.

**The ask (Mathew, 2026-11-05):** the next big implementation is a daily leaderboard. Every player's run should feel meaningful, not just the top 100's.
- It started as a handoff doc that was written without project context.
- This design keeps that doc's intent and uses the code as the truth.

**Pillar it serves:** "I want tomorrow's" (quality plan §1). It also replaces the result screen's missing rank (HOOK-BACKLOG RES-3).

**Reverses an old non-goal.** The 2026-10-24 design ruled out "a ranked leaderboard or global score ladder". Mathew is changing that on purpose.

## 1. Goals, non-goals, anti-goals

**Goals**
- One ranked run per account per day, on the same seed for everyone.
- Every finished run shows a percentile. The day's top run is visible, and players can be found by username.
- Forged runs don't stay on the board.

**Non-goals (this build)**
- Rewards for top runners. They come later, as cosmetic or status only, never power.
- A watchable replay viewer. Mathew: not planned.
- Changes to endless balance. The cap audit runs separately, before this build (§9).

**Anti-goals: these would make it a failure even if it works**
- **A sign-up wall before the first run.** Guests always play. The game stays "jump in".
- **An honest run marked as cheating.** Verification must never reject a real phone run because of a technical mismatch (§6).
- **A board that disagrees with the share card.** The rank must follow the Lab depth players see.

## 2. Mathew's decisions (2026-11-05)

| Topic | Decision |
|---|---|
| Backend | Cloudflare, where the game is already played. Workers for the API and D1 (SQL) for data. |
| Sign-in | A unique username plus a secret key kept by the browser. Recovery (email or passkey) is optional and can come later. |
| Day rollover | One shared rollover for the world: **midnight US Eastern** (follows US daylight saving). This replaces today's local-date seeds. |
| Ranking | **Lab depth, then time alive.** At 6/6, killing the boss beats dying to it, and among players who killed it and filed the report, the faster clear ranks higher. Diving deeper is +1 at once, so it outranks both. DIVE DEEPER is always right for a ranked run. That's accepted. |
| Game updates | **Sim changes ship only at rollover.** Visuals and UI can ship any time. There is one sim version per day. |
| Guests | They see where they *would have* placed, for example "top 22% today. Claim a name to rank tomorrow". Guest runs never enter the board. |
| Quitting | **Starting the dive uses the run.** An unfinished run is scored at its last checkpoint. |
| Replays | Input logs are kept for verification only. No viewer is planned. |
| Scope | Accounts, ranked runs, checks, verification of the top runs, the board, username search, and rank on the result screen. |

These stand from the handoff doc: scouting the seed is fine (practice runs, studying builds). Forgery is not. Rewards are cosmetic only.

## 3. Prior art
- **Spelunky 2 daily:** one attempt, and starting counts. Quitting doesn't refund the run. The "starting uses the run" rule comes from here.
- **Wordle:** local-date puzzles. Rejected here because one board would then stay open for about 50 hours worldwide.
- **Trackmania and osu!:** submit inputs, and the server or a reviewer replays them. Replay is the standard defence against forged scores in deterministic games.
- **Rune (multiplayer JS games):** browsers don't promise identical `Math.sin`/`cos`/`atan2`/`hypot` results, so deterministic JS games ship their own math ([Rune's write-up](https://developers.rune.ai/blog/making-js-deterministic-for-fun-and-glory/)). This shapes §6.

## 4. How it fits together

```
browser (game)                         Cloudflare Worker (API)                  D1
  DIVE (ranked) ── POST /runs/start ──> issue a run ticket ──────────────────> runs: started
  each floor    ── POST /runs/:id/checkpoint (depth, time, build) ─────────> runs: last checkpoint
  death / file  ── POST /runs/:id/finish (result + input log) ──> cheap checks ─> runs: passed | rejected
  result screen <─ GET /days/:day/rank?depth&time ── percentile + position <── query
                                        nightly job after rollover: replay the day's top runs ─> verified | rejected
```

- **Ticket at DIVE.** The server issues the ticket. A second ticket for the same account on the same day is refused, so the second run plays today's seed unranked, as scouting. *(My call.)* A guest who claims a name after playing ranks from tomorrow, matching the "Claim a name to rank tomorrow" line Mathew approved.
- **Stale tabs.** The ticket request carries the client's sim version. If it isn't today's, the server refuses the ticket and the client reloads *before* the dive starts. An honest run is never rejected for being on an old version. *(My call.)*
- **Checkpoints.** One is sent when each floor ends, and one every endless floor. Each carries the input log since the last checkpoint, so every run can be replayed up to its last checkpoint.
  - An abandoned run ranks at its last checkpoint's depth and time, and its replay is checked up to that point.
  - Quitting can't beat playing on: depth and time only grow, so a run's last checkpoint is never better than where it would have ended. *(My call.)*
- **Cheap checks on every finish:**
  - the claimed time alive is no more than the real time since the ticket;
  - depth and time are consistent with the floor clock (25 s floors);
  - the build is legal: real ids, levels 1 to 3, no more than the run could have earned;
  - the version is today's sim version.
- **Replay of the top runs only.** The top 50 of each day are replayed, plus any run that would enter the top 50 after the board closes. Replaying every run isn't needed, and the CPU would cost far more. *(My call: top 50.)*

## 5. Accounts
- **Claiming a name:** a username (unique, case-insensitive) plus a random secret the browser stores. Requests are signed with that secret (or a token derived from it).
- **Recovery:** losing the browser's storage loses the account unless recovery was added. That's accepted for now. Email or passkey recovery is a later slice.
- **Claim before the first dive (Mathew 2026-11-11):** a guest's briefing offers "Claim a name" above DIVE, so the first run can rank. The ticket is still asked at DIVE, so this doesn't loosen the rule below: a guest who already played today has no dive left to rank.
- **Per-network cap (Mathew 2026-11-11):** one phone in several browsers or incognito tabs is several accounts, and a website can't tell they're one device. So at most `NET_CAP` (3) accounts get a ranked ticket from one network a day; past that the run is practice. Only `sha256(IP_SALT|day|network)` is stored (IPv6 by its /64), so it can't be read back or linked across days. Shared wifi can hit the cap; that's accepted. The strong fix (Sign in with Apple or a passkey) is a later slice.
- **No retroactive claims:** a guest who claims a name after playing can't rank that day's run. *(My call: otherwise you could play first and only claim a good run.)*
- **Username rules:**
  - 3 to 16 characters: letters, digits and underscore;
  - a small blocklist for slurs;
  - you can't rename to a name someone else has used.

  *(My call.)*

## 6. The run record and verification

**What a run holds:**
- the account, the day (rollover date, ET), and the sim version;
- the ticket time and the finish time;
- the result: the Lab depth (as the floor reached), time alive, whether the boss was killed, kills, and the build (ids and levels);
- the checkpoints;
- the input log;
- a status: started, passed checks, verified, rejected, or abandoned (ranked at its checkpoint).

**The input log:**
- one entry per sim step: the step's `dt` and the input (`game.step(dt, input)` in `src/main.js`);
- the live loop uses a varying frame time, so `dt` must be recorded exactly, as a full float;
- it's stored compressed (inputs barely change between frames);
- it also records every choice made outside `step`: the draft, picks, reels, rerolls, rewards and the endless choice, each in order;
- it records `day.firstMeet`, which `game.js` takes from local history and which lengthens the boss entrance by 0.5 s. Trusting the client on this is harmless, because it only changes a cue. *(My call.)*

**Determinism: the main technical risk.**
- The sim is deterministic in one engine: all randomness goes through `rngFor`, and the headless bots replay the real `game.js`.
- The sim makes about 145 calls to `Math.sin`, `cos`, `atan2`, `hypot`, `pow` and `sqrt` (`src/*.js`).
- Engines aren't required to agree on the last bit of `sin`, `cos`, `atan2`, `hypot` or `pow`. A Safari run replayed on the server's V8 could therefore drift and fail.
- `+ - * /` and `Math.sqrt` are exact everywhere.
- **The build's first task:** move the sim onto a small math module of our own, built from exact operations only (for example, a port of fdlibm's sin, cos and atan2, plus our own hypot). Then prove a recorded run replays identically in Node and in Safari or Chrome. Rendering code keeps using `Math`.
- **Until that proof passes:** a replay that disagrees only marks the run "needs review". It never rejects it.

**Replay proof (2026-11-06):** the tools are in place (`tools/replay.mjs`, `tools/replay-proof.html`, `L` in `?sim`, `src/sim-version.js`). Node 24 vs Chromium was checked on 2026-11-06 with a 4m15s headless bot run (15,286 steps, floor 6): `node tools/replay.mjs` and `replay-proof.html` in Chromium printed byte-identical JSON. Safari is pending, so `REPLAY_PROVEN` stays false until Mathew records a Safari run. How to run it:
1. `node tools/serve.mjs`, then open `http://localhost:8790/?sim` in Safari.
2. Play 4+ minutes, then press `L` to download `daily-lab-<key>-1.runlog`.
3. `node tools/replay.mjs <file>` prints the replay JSON.
4. Open `http://localhost:8790/tools/replay-proof.html` in Chrome, choose the same file.
5. Compare the two JSON lines; if identical, write "Safari 1x / Chrome / Node 24" here and set `REPLAY_PROVEN`.

**A rejected run** drops off the board. The account sees "this run couldn't be verified". *(My call: no bans in this build. Repeat rejections are for Mathew to review by hand.)*

## 7. The rollover change (the game, not just the server)
- These all move from the local date to the shared ET rollover:
  - today's key (`src/daily.js`);
  - the one-attempt-per-day lock (`src/storage.js`);
  - streaks;
  - the "next specimen" countdown.
- The server's clock decides which day a ticket belongs to. A client whose clock is wrong is corrected by the server.
- History already stored under local-date keys stays as it is.

## 7b. Shipping sim changes at rollover
- **Today:** Cloudflare Pages deploys every push to `main` (Mathew, 2026-11-05). The art agent pushes to `main` often, so today a sim change can go live mid-day.
- **The rule binds every agent and person who pushes to `main`.** Visual and UI changes deploy on push as now. Anything that changes the sim waits for midnight ET.
- **Each sim version is stamped** (a version id from the sim files). The Worker keeps every day's sim build so the nightly job can replay that day's runs.
- **The builder chooses the mechanism.** For example, a scheduled deploy at midnight ET for sim changes, or a CI check that holds a push touching sim files until rollover. Which files count as "the sim" has to be listed explicitly (`src/` minus `src/render` and `src/ui`, to check).
- **A sim commit holds the pushes after it** (accepted in the final review, 2026-11-06). `live` only fast-forwards to `main`, so once a sim commit lands on `main`, every later push (UI and art included) waits with it for the next rollover. To keep visual changes flowing, land sim commits on their own, close to midnight ET. Mathew decides whether to keep sim and visual commits apart. A server-only fix can still ship the same day: a manual `promote-live` run with `worker_only` redeploys the Worker at `live`'s SIM_VERSION (server/README.md).

## 8. Rank on the result screen

The autopsy's close step (boss-to-ending design §4, step 5) gains one rank line under Lab depth.

**A ranked run** shows:
- "Top 18% today · #412 of 2,290 so far";
- the day's top run underneath: name, depth and time.

The percentile is "so far", because the board stays open until rollover.

**A guest** sees: "Would have placed top 22% today. Claim a name to rank tomorrow."

**Offline or failed:** the line says "rank unavailable". Nothing is ever invented from bot runs (decided 2026-11-03).

**The board** is one page: today's top runs, your own row, and a username search. It shows a player's run of the day: depth, time and build.

## 9. Before this build: the endless cap audit (separate, small)

Endless death is already built in, not empirical. The rules that end every run:
- enemy health doubles every 45 s after 3 minutes of endless;
- boss floors hold until the boss dies;
- a stalled boss floor escalates after 115 s.

Even with every augment maxed, simulated runs stop at depth +30 (measured 2026-11-05). Two possible escape routes are untested:
1. **Reaction hits.** They're capped at 50% of the enemy's max health, so they grow with the enemy.
2. **Diver speed.** Speed items may make the diver faster than the enraged boss (180 units/s).

The audit tests both headless and closes whichever one holds. The board needs it first: one unbounded run would sit at #1 forever.

## 10. Left to the builder
- Worker routes and the D1 schema details, the compression format, and the nightly job (Cron Trigger or Queue).
- How a request is signed with the device secret.
- The board page's layout. It reuses the lab UI (`src/ui/lab.js`).
- **Cost:** replays need more than the free plan's 10 ms of CPU per request. The Workers Paid plan ($5/month) allows up to 5 minutes ([limits](https://developers.cloudflare.com/workers/platform/limits/), [pricing](https://developers.cloudflare.com/workers/platform/pricing/)). D1's free tier is enough at launch. *Plan (2026-11-05): the nightly replay runs in a GitHub Action in Node instead. It checks out each day's sim commit (tag `sim-<version>`), so it has no CPU cap, and the Worker never keeps old sim builds. Free plans cover launch.*

## 11. Gate
- `node --test` passes, and `node tools/verify_build.mjs` prints "ALL GATES PASSED".
- **Replay proof:** a run recorded in a browser (Safari and Chrome) replays to the same result in Node.
- **Checkpoint scoring:** a ranked run that's abandoned mid-run shows up on the board at its checkpoint.
- **Second runs:** a second dive on the same day plays as practice.
- **Guests:** a guest sees "would have placed" and never appears on the board.
