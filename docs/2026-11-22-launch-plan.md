# Launch plan: from playtest build to a public daily game

> **2026-12-12:** the current state and what's left are in `docs/2026-12-11-completion-audit-and-plan.md` (Progress section) and `docs/2026-12-12-soft-launch-kit.md`. Read those first.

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
  - **The app icon:** fixed 2026-12-12. Gemini's mint-diver draft (on `l4-review.html` since 2026-12-08) is now `assets/ui/app-icon-{1024,512,192,180}.png`, and the maskable 512 is the same icon scaled into Android's safe circle.
  - **The result screen's middle socket** sits blank and grey when there's no BOARD button (practice, or no board). It reads as a dead button.
  - **The wardrobe's eight suits** are recolours of the mint sheets. Their drawn-art plan waited on the 8-direction diver, which is gone, so the recolours can be the final art.
  - **What's new** ends at update 10 (22 Nov).
- **Made (2026-12-06):**
  - **The link preview:** `assets/ui/share/link-card-1200x630.png`, drawn in the page with the game's own sprites and fonts (the mint diver with the rifle, the Pyroclast). `index.html` points `og:image` at `daily-lab.pages.dev` with `summary_large_image`. Move the address to the domain when there is one.
  - **Five phone screenshots** at 1170×2532 (iPhone, 390×844 at 3x) in `docs/store/`: the dossier, the dispenser, a floor-5 surge, the Dread Maw's charge (all from real play) and the board (the review page's fixture). They live outside `assets/`, so they don't ship to players.
  - **A maskable icon:** `assets/ui/app-icon-maskable-512.png`, the porthole inside Android's safe circle, listed in `app.webmanifest`.
- **Still to make:** the 15-second clip. The game's clip maker records it on a phone after a run ("save clip"), so it's Mathew's to take from a good run.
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
- **The app icon:** done 2026-12-12 (the mint diver in the porthole is live).
- **The link preview** (1200×630): done 2026-12-06.
- **Five phone screenshots:** done 2026-12-06 (`docs/store/`). **The 15-second clip** is Mathew's to record on a phone.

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
#### Phone basics, checked (Claude, 2026-12-08)

All checks ran in headless Chrome over the DevTools protocol at phone sizes, against `node tools/serve.mjs`.

**1. Frame rate in a floor-5 surge: passed on the desktop stand-in. A real phone is still to do.**
- **Setup:** 390×844 at 3x density (the canvas draws at 900×1948). Dev kit floor 5, an 8-item build (Stage 3), god mode, the diver strafing.
- **Measured:** the last 6 s of the floor (the surge), with the enemy cap at 23.

| CPU throttle | Runs | Surge fps | Frame gap p95 | Frames over 22 ms | Script time per frame, avg / p95 |
|---|---|---|---|---|---|
| 4x | 3 | 60.0 | 16.7–16.8 ms | 0% | 3.3–3.5 / 4.7–5.2 ms |
| 6x | 3 | 59.9–60.0 | 16.8 ms | 0% | 4.6–4.9 / 6.5–6.9 ms |

- **On a busy machine** (2026-12-07, other sessions running): 4x still held 59.9 fps with 0% over 22 ms. 6x fell to about 52 fps with 11% of frames over 22 ms.
  - The automatic reduce-effects switch (`render/perf.js`) tripped, and with effects reduced 6x held 59.5 fps (1% over 22 ms).
  - Profile: no JS hotspot. About a third of the time is native canvas work (`drawImage`, `save`/`restore`).
- `SLOW_MS` is left at 45 fps. Lowering it made the sticky switch trip on a loaded 4x run.
- **Limit:** CPU throttling does not slow the GPU, and the Mac's GPU is fast, so canvas fill cost on a real phone is untested.

**2. 360 px wide: passed.**
- **Screens:** briefing, home, settings (top and scrolled), stats, board, fight HUD, dispenser, result card, plus the intake form.
- **Sizes:** 360×640, 390×664, 360×780 and 390×844.
- No page scrolls sideways anywhere. Nothing on screen spills past the viewport, other than the dev-only Reset run knob.
- Settings scrolls inside its sheet, so FILE AND CLOSE can be reached at 360×640.
- **Fixed:** the home screen's SETTINGS label ran 2 px past the right edge of its 54 px panel. The panel is now 66 px wide (`ui/home.js`).

**3. Text size: fixed against the floor. Absolute size on short screens is a decision for Mathew.**
- **The floor:** 12 px. That is the smallest sentence copy the game already sets on its 390×844 stage (`.dl-offer .ln` 12 px, the intake form 12.5 px).
- **Raised to the floor:**
  - every 11 px label: dossier, home, settings, pause, intake, intro report, career, archive, board, doors and the autopsy;
  - the waiver footnote on the intake form, from 8.5 to 12 px;
  - the debrief polaroid, now full size instead of scaled to 0.8, so its handwritten caption renders at 12 instead of 9.7.
- At 390×844 nothing in the DOM now renders under 12 px, apart from the dev-only Reset run knob.
- **Canvas HUD labels:** raised as far as their plates allow. DEPTH went from 6.5 to 7.6 px, XP from 8.7 to 9.8, LV from 9.8 to 10.8. They are stamped labels beside 15–18 px numbers, and they stay under the floor.
- **Short screens:** the lab screens are one 390×844 stage, scaled to fit the window (`ui/scene.js` `fitScale`), so a short window shrinks everything together.
  - At 360×640 the scale is 0.76; at 390×664 (a typical phone browser tab) it is 0.79.
  - At 360×640, 12 px labels render at about 9 px and 13 px copy at 9.9 px.
  - Raising font sizes can't fix this; only a different fit can.
- **Proposal (provisional):** let the stage fit by width down to about 0.88 and crop the art's empty top and bottom margin rather than shrinking. Hades and Dead Cells on phones keep UI scale fixed and let the scene crop.
  - This is a design call for Mathew, because DIVE and TRANSMIT sit near the bottom edge.
- **Small tap targets** (reported, not changed):
  - the stats footer keys are 40–64 × 17 px at 360×640;
  - the board's stat tabs are 49 × 20 px.

**4. Reduce-effects and screen shake: fixed.**
- **Already worked:** the fight's shake goes through `shakeScale` in `main.js` `frame()`. Reduce effects reaches the fight (`fx.low`, damage numbers) and card finishes (`dl-calm`).
- **Fixed:** the dispenser never received the reduce-effects setting. Its machine shake and the score tally's sheet shake ignored the Screen shake slider.
  - Both now take the player's setting: `machineShake` in `dispense.js`, `tallyShakeAmp` in `ui/tally.js`.
  - `main.js` now passes `reduceFx` and the shake scale to all four dispenser calls and to the result screen.
- **Tests:** `tests/dispense.test.js` and `tests/tally.test.js` check that shake 0 gives no offset.

**5. Board offline: passed.**
- **How:** a claimed-name dive on a plain local build (with a board client), with every request to the board host failing in three ways:
  - connection refused;
  - HTTP 500;
  - no answer at all.
- Refused and 500 showed "BOARD OFFLINE · UNRANKED" at once. No answer showed it after the 3 s wait.
- No exception and no console error in any of the three.
- **The tag:**
  - it sits bottom centre (y 606–630 at 360×640) and takes no taps;
  - it stays through the run;
  - the result's rank line fails quietly (`resultRankLine` returns null).

**Also fixed for the gate:** `node --test` had been failing since `aa483e7` (2026-12-06). It loaded the sound test page `src/sound/test-page.js` as a test. The page is renamed `src/sound/sound-page.js` and `sound-test.html` points at it.

**For Mathew, on a real phone:**
1. **Frame rate:** a floor-5 surge on a mid-range Android. On a local build, `?dev` → Frame meter shows fps and the slowest 5% of frames. The meter only runs on localhost, so on an Android phone use Chrome's USB port forwarding (desktop `chrome://inspect` → Port forwarding 8790 → localhost:8790), then open `http://localhost:8790/?dev` on the phone.
2. **Text size:** decide whether short phone browser tabs keep the uniform shrink, or get the width-fit crop above.
3. **Tap targets:** check that the stats footer keys (17 px tall) can be hit.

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
