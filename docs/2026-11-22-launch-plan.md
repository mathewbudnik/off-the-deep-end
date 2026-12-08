# Launch plan: from playtest build to a public daily game

**Decision (Mathew, 2026-11-22):** stop the scope creep and ship. Until launch:
- no new mechanics;
- work only on what blocks a public launch, in the order below;
- everything else waits for a post-launch update.

**Supersedes:** the order of `docs/ROADMAP.md` until launch. The roadmap's phases still describe the game after launch.

## Feature freeze: what's in, what's parked

**In the launch game:**
- the daily run: 6 floors, events, the layered boss, endless;
- items, reels, pods, contaminated doses;
- the depth-3 trades on the dispenser (3.3);
- the score and the board;
- practice, the orientation run, the autopsy, the share card;
- the career so far, the Archive as it is.

**Parked, out of the game, code kept:**

| What | Why | Where it sleeps |
| --- | --- | --- |
| Section doors (3.1) | the door screen was one screen too many between floors | `src/doors.js` `DOORS_ON = false`; their game tests are skipped as parked |
| Rifts | a new system; post-launch | `docs/2026-11-22-rifts-design.md` (draft) |
| SCRAP (3.3) | the machine can't show it | design doc §"SCRAP is out" |
| Phases 4 and 5 (biomes, more enemies and items, Hazard levels, the weekly Breach) | content for after launch | ROADMAP |

**The freeze rule:** if a playtest says something is unfun, the fix is to tune it or park it, never to add a system.

## Launch blockers, in order

Each blocker has a "done when". Owner: **M** = Mathew, **C** = a code agent, **G** = Gemini (art from a brief).

### L1. Settle the open slices (M plays, C tunes)

Six slices are "built, waiting on a phone playtest":
- Phase 0: 0.3 and 0.5;
- doses (3.2);
- the 3.3 trades;
- the floor-end visit;
- the item tuning pass.

Play each on the phone. Keep, tune or park it.

**Done when:** no slice in ROADMAP says "waiting on a phone playtest", and each one is either kept (the roadmap says so) or parked (in the table above).

### L2. A release pipeline you can trust (C)

- **The problem:** a sim change goes live only from GitHub's scheduled runs at 04:00, 05:00 and 06:00 UTC. On 2026-11-22 none of them fired, so the new build missed its rollover. With players, a missed rollover is a stale day at best.
- **The fix:** a manual "promote at rollover now" input on the workflow, allowed only inside the ET window. A check after the window that pages Mathew (a GitHub issue or an email) if live's sim isn't main's. And one command that does what a rollover does (tag, Worker deploy, Pages upload), so a rollover can be done by hand.
- **The nightly verifier** (`verify-board.yml`) must also report failures somewhere Mathew sees them.

**Done when:** a sim change reaches live at the next rollover without anyone watching, and a missed rollover tells Mathew within the hour.

**Built (2026-11-22):**
- **The finding:** GitHub has never fired either workflow's schedule (no scheduled run of `promote-live` or `verify-board` from 2026-11-06 to 2026-11-22). Every rollover so far was started by hand, and **the nightly board verifier has never run**.
- **The Worker is now the clock** (`server/src/cron.js`, `wrangler.toml` `[triggers]`):
  - it dispatches `promote-live` at 15 past 04-07 UTC with `rollover=true` (two dispatches a night fall in the ET window, in both seasons);
  - `verify-board` at 06:40 UTC;
  - the new `rollover-watch` at 08:30 UTC.
- **A manual "promote now":** `promote-live` with `rollover` ticked. A dispatched run with live already on main stops at once.
- **Alerts:** the watch opens an issue when live is still behind main's sim after the window. The verifier opens one when it fails.
- **Left for Mathew** (`server/README.md` "Going live", step 8):
  - create the GitHub token and `wrangler secret put GITHUB_TOKEN`;
  - redeploy the Worker (`promote-live` with `worker_only`).
- **Not done** until that's in place and one night has rolled over by itself.

### L3. The public build's switches (C)

- `PLAYTEST = true` in `src/main.js` puts the dev kit and "Reset run" on the public link. Set it to false, and keep both behind `?dev` on localhost only.
- Check every "playtest" or "dev" path for a way to replay the daily, skip floors or reach god mode on the public site.
- The board must take only runs that played under the public switches.

**Done when:** a test fails if the public build can reset an attempt or load the dev kit, and the live site shows neither.

**Built (2026-11-22):**
- **One switch:** `src/release.js` `RELEASE`. `main.js`'s `PLAYTEST` is its opposite. On localhost, `?dev` still opens the dev kit and the reset either way.
- **`tests/release.test.js`:**
  - with the switch on, the public build has no Reset run (the locked screen, the result screen and the dev kit all build it only from `onReset`) and no dev kit, signed in or not;
  - with it on, `wrangler.toml`'s `ORIGIN` must drop the `trycloudflare` tunnel and have no wildcard.
- **The board was never at risk:** the server hands out one ranked ticket per account per day (`UNIQUE(account_id, day)`). A reset attempt comes back as practice, so a reset was a fairness and look problem, not a cheat.
- **Flip it at soft launch (L7),** not before: Mathew still uses Reset run to playtest. The flip is two lines (`RELEASE = true`, `ORIGIN` without the tunnel), and the test refuses one without the other.

### L4. The face of the game (G draws, M approves, C wires)

- **The diver cleanup pass** (`docs/2026-11-22-diver-cleanup-pass.md`): `diver_e_idle`, run, hit and dash, then `diver_s_idle`. Every screenshot and trailer shows this character.
- **Placeholders a player can see:** code-drawn item icons (two-letter codes), the chain gauge and other "code-drawn until art lands" pieces (Phase 3b's art list). Make a list with `tools/review.html`, then draw each one or cut it from the screen.
- **The store and share images:** the app icon, the link preview image, 3 to 5 phone screenshots, a 15-second clip from the game's own clip maker.

**Done when:** no screen in a normal run shows a placeholder, the diver sheets are approved and live, and the share images exist at their final sizes.

#### The placeholder list (Claude, 2026-12-07)

How it was found:
- 14 headless runs covering all 7 boss strains and 35 items, drawing every frame, with every sheet the renderer asked for and didn't have logged.
- The 41 `review.html` views at phone size.
- A live phone-size run of the briefing, the Dispensary, the fight and a pod breach.

Screenshots are in `docs/l4/`. Each decision is provisional until Mathew approves it.

**Draw (Gemini; drafts on `l4-review.html`, wired only after approval):**

| # | Placeholder | Seen | Screenshot | Note |
|---|---|---|---|---|
| 1 | The corner HUD panels: riveted plates, wells, the `x1` chain plaque, the XP tube and the depth fuses | every fight | `l4/hud-panels.png` | Code-drawn since V4, because the Gemini kit (`assets/ui/hud/panel_*`, `score_nixie`, `plaque_multiplier`, `chain_gauge`) has its numbers baked in. Brief: the same kit with empty wells. The numbers, fuses and fills stay live in code. This also closes Phase 3b's chain-gauge item. |
| 2 | Mini-Me Maker's gunbot hit (`fx/gunbot_hit`): a mint ring | runs with the item | `l4/fx-placeholders.png` | 32×32, about 4 frames |
| 3 | Bloodrush's cut (`fx/rush_cut`): a code-drawn red and white X | runs with the mythic | `l4/fx-placeholders.png` | Drawn over the small `rush_slash` sprite because that sprite was hard to see (2026-11-11). Draw it large. |
| 4 | Midas Apocalypse's gild (`fx/gild_on`, a gold ring closing) and shard (`fx/gild_shard`, a gold streak) | runs with the mythic | `l4/fx-placeholders.png` | Gold is "loot" warmth, which is on-spec |

**Cut (code only, reusing existing art):**

| # | Placeholder | Screenshot | Fix |
|---|---|---|---|
| 5 | The pod breach warning on the left and right walls: a flat purple polygon (`drawDent`) | `l4/breach-dent.png` | The breach itself already rotates `hope/breach_top` for side walls. The warning should do the same. |
| 6 | The coach line at the bottom of the screen: a plain dark box | `l4/coach-box.png` | Frame it with the existing `ui/terminal_frame_9slice` |

**Keep code-drawn.** These must match a hitbox, a meter or a live number exactly, so art would lie. Mathew may overrule.
- Boss telegraphs and danger zones (danger yellow).
- Item reach rings.
- The status buildup meter over a foe (`l4/status-meter.png`).
- Needle Nose's laser, stretched to its real hit line (`l4/needle-lance.png`).
- Bloodrush's ready ring and target ticks, drawn over the `vfx/rush_ready` sprite.
- Damage numbers.

**Already fixed, nothing to do:**
- The two-letter item icons: all 65 items load a Gemini icon, so the code tile never draws in a run.
- `web.js`'s element tags: nothing shows that screen.
- The boss strip: drawn from Gemini's A7 sheets. The "code-drawn" comment in `draw.js` is stale.

**Waiting on the gemini-diver session:**
- The diver's paper-doll pieces and suit damage stages. These draw nothing when missing, so they show no placeholder.
- The wardrobe suits, which are the mint sheets recoloured flat.

**Share images:**
- **The app icon** (`assets/ui/app-icon-{1024,512,192,180}.png`): it exists but is off-spec. It shows a dark diver with a red visor and a yellow-eyed creature, not the mint hero. Regenerate it with the mint diver.
- **The link preview** (1200×630): none exists yet. Make it now; the `og:image` tag still waits on the domain (L6).
- **3 to 5 phone screenshots and the 15-second clip:** pending until the new diver is live.

Not in a normal run, so out of scope: the section doors (parked), the synergy web, and the dev and review pages.

### L5. Strangers can play it (M runs it, C fixes)

- **A cold-player test:** 5 to 10 people who have never seen the game. Each plays the orientation run and one daily on their own phone, with nobody explaining. Write down where each stalls or quits.
- **Fix what they hit first:** most likely onboarding (S8), floors 1–2 difficulty (the mercy idea in 0.3) and reading the dispenser.
- **Phone basics:**
  - a steady frame rate in a floor-5 surge on a mid-range phone (`src/render/perf.js`);
  - works at 360 px wide;
  - text size;
  - the reduce-effects and shake switches.

**Done when:** at least 7 of 10 cold players finish the orientation run and one daily unaided, and the frame-rate test passes on a mid-range phone.

### L6. A product, not a link (M decides, C builds)

- **A domain.** Then the link preview image (`index.html` waits for the final domain), the Worker's address and the Pages address.
- **Privacy policy and terms**, linked from Settings and the intake form. They cover accounts (a username and a device secret), the board (public names and runs), counts (per-day device counts, no personal data) and replays.
- **Contact:** an address for name complaints and takedowns; the blocklist is in `server/src/blocklist.js`.
- **Keeping your name:** an account lives on one device's secret today (`server/src/accounts.js`), so a lost or reset phone loses the name. The minimum for launch is a recovery code shown once and kept by the player. Cloud save comes later.
- **Install and offline:** the home-screen install works (`app.webmanifest`). Offline play needs a service worker (Phase 6); for launch, at least say clearly when the board can't be reached.
- **Numbers to judge marketing:** the counts already record shares, opens from a link, dives and next-day returns (`src/counts.js`). Add "finished orientation" and "reached depth 3" so the funnel reads end to end, plus a private page to read them.
- **Costs:** check the Worker, D1 and replay storage costs at 1,000 daily players. The "top 3 replays only" plan in Phase 6 is the lever if needed.

**Done when:**
- the game is on its own domain with a working link preview;
- privacy and terms are live;
- a player can recover their name on a new phone;
- the funnel page shows a day's numbers;
- the cost at 1,000 players a day is written down.

**Built (2026-11-23):**
- **Rate limits:** per-address limits on new accounts, writes and reads (`server/src/router.js`, `wrangler.toml` `unsafe.bindings`). The Worker gets them on its next deploy.
- **Name recovery:** Settings has a "Name recovery" box. It shows this phone's recovery code (the account's id and secret) and restores a code on a new phone, checked against `GET /me`. There's no server change.
- **Board offline:** a dive that couldn't get a ticket in time shows "BOARD OFFLINE · UNRANKED". A late ticket that still ranks the run removes it.
- **Funnel:** two new counts, `orient` (done or skip) and `depth` 3. `node tools/funnel.mjs [days]` prints the funnel from `/admin/counts`.
- **Privacy and terms:** drafts in `privacy.html` and `terms.html`, staged for Pages and linked from Settings. Mathew checks them and fills `[CONTACT]`. `tests/release.test.js` refuses a release build that still has the blank.
- **Costs:** `docs/2026-11-23-launch-costs.md`. Workers Paid ($5 a month) from about 300 players a day. Replays fill D1's 10 GB in about 4 months at 1,000 a day, so cut replays or move them to R2 before then.
- **Left for Mathew:** the domain, the contact address, and reading both pages.

### L7. Soft launch, then launch (M)

- **Soft launch:** a small group (friends, one roguelike community) for 7 days. Watch the day-2 and day-7 return, crashes and board disputes.
- **Fix only what the week shows.**
- **Then market:** the store and share images from L4, a post with the clip, the daily link.

**Done when:** a week of soft launch with no missed rollover, no unverifiable board run and no blocker bug.

## After launch (the first updates, in roadmap order)

Unpark in small updates, one at a time, each with its own patch note (`src/patch-notes.js`):
1. the doors or the rifts (one of them, decided by playtest);
2. career depth and skins;
3. the Bestiary;
4. Hazard levels;
5. biomes.

A daily game benefits from a steady drip of these.
