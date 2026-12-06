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

**Audit (2026-12-06):**
- **How it was checked:**
  - Seven whole dailies (2026-12-06 to 12-12) played through the real renderer by the harness autopilot, floors 1–6 and into endless, logging every sheet the renderer asked for and didn't have.
  - All 41 views in `tools/review-views.mjs`, shot at phone size.
- **Done:**
  - The diver is the cleaned `diver_e_*` sheets with the two-handed hold, side-on at every aim; the n, s, ne and se sheets are gone (Mathew 2026-12-05).
  - All 65 items have approved `icons/icon_<id>` art, so the two-letter placeholder tiles never show.
  - The boss strip, chain gauge, rule stamps (`ui/rules/*`), walls, dose cabinet, pause key and every special enemy's own sheet have landed. The review notes that still call these code-drawn are stale.
- **No placeholder shows in a normal run.** What's missing are animations, and the renderer already falls back when one is absent:
  - every boss's `_flinch`;
  - the Lens's `_tell`, `_recover` and `_cage`;
  - `lunger_recover`, `eel_recover` and `shieldbearer_flinch_up`;
  - `boss_amalgam_tentacles` and `_sacs`;
  - `hope/breach_left` and `_right`, which use `breach_top` turned.
  Polish, not a blocker.
- **Worth a look (M):**
  - **The app icon** (`assets/ui/app-icon-*`) shows a grey and black diver in a porthole, not the mint diver.
  - **The result screen's middle socket** sits blank and grey when there's no BOARD button (practice, or no board). It reads as a dead button.
  - **The wardrobe's eight suits** are recolours of the mint sheets. Their drawn-art plan waited on the 8-direction diver, which is gone, so the recolours can be the final art.
  - **What's new** ends at update 10 (22 Nov).
- **Made (2026-12-06):**
  - **The link preview:** `assets/ui/share/link-card-1200x630.png`, drawn in the page with the game's own sprites and fonts (the mint diver with the rifle, the Pyroclast). `index.html` points `og:image` at `daily-lab.pages.dev` with `summary_large_image`. Move the address to the domain when there is one.
  - **Five phone screenshots** at 1170×2532 (iPhone, 390×844 at 3x) in `docs/store/`: the dossier, the dispenser, a floor-5 surge, the Dread Maw's charge (all from real play) and the board (the review page's fixture). They live outside `assets/`, so they don't ship to players.
  - **A maskable icon:** `assets/ui/app-icon-maskable-512.png`, the porthole inside Android's safe circle, listed in `app.webmanifest`.
- **Still to make:** the 15-second clip. The game's clip maker records it on a phone after a run ("save clip"), so it's Mathew's to take from a good run.

### L5. Strangers can play it (M runs it, C fixes)

- **A cold-player test:** 5 to 10 people who have never seen the game. Each plays the orientation run and one daily on their own phone, with nobody explaining. Write down where each stalls or quits.
- **Fix what they hit first:** most likely onboarding (S8), floors 1–2 difficulty (the mercy idea in 0.3) and reading the dispenser.
- **Phone basics:**
  - a steady frame rate in a floor-5 surge on a mid-range phone (`src/render/perf.js`);
  - works at 360 px wide;
  - text size;
  - the reduce-effects and shake switches.

**Done when:** at least 7 of 10 cold players finish the orientation run and one daily unaided, and the frame-rate test passes on a mid-range phone.

**Phone basics, desk check (2026-12-06):** all four pass in headless Chrome at phone size. Nothing needed a code fix.
- **Frame rate:** the real loop, driven by the harness autopilot, at 390×844 ×3 (the canvas is 900×1948).
  - **Floor-5 surge** (25–28 foes, 6 items): 60 fps. A frame's script work at 4× CPU slowdown (Chrome's mid-tier phone) is 6–7 ms at p95 and 15 ms at most, inside the 16.7 ms frame.
  - **Deep endless** (depth 16–17, 8–10 items, 30–35 foes): 60 fps. At 4× slowdown, 5–6 ms at p95 and 27 ms worst.
  - **The only hitch** is one 183 ms frame as the dispenser opens. That's a menu, not play.
  - **Not covered:** the phone's GPU and its heat over a long run. The "Done when" still needs a real mid-range phone; `?dev`'s frame meter shows fps there.
- **360 px wide:** all 41 review views at 360×740.
  - No page scrolls sideways.
  - Art that bleeds past the edge is the lab backdrop, on purpose. The personnel file's title strip is a sideways scroller.
  - At 740 px tall, the settings sheet's bottom links (credits, privacy, terms) and, with Larger paper text, FILE AND CLOSE sit below the fold. The sheet scrolls (`overflow-y:auto`) but has no scrollbar or other cue.
- **Text size:**
  - The smallest DOM text is 11 px: small uppercase labels such as STATION 4 and ITEMS LOGGED.
  - One exception is the intake's 8.5 px fine print ("Previous revisions of this form are void…"), which is flavour.
  - Larger paper text (×1.15) is in settings.
- **Effect switches:** a surge with Reduced effects, Screen flashes off and shake 0, beside the defaults. The damage numbers are gone and `dl-calm` is on. `tests/settings.test.js` checks that every setting reaches what it controls.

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
