# Daily Lab roadmap: from a good run to a complete roguelike

> **2026-12-12:** the current state and what's left are in `docs/2026-12-11-completion-audit-and-plan.md` (Progress section) and `docs/2026-12-12-soft-launch-kit.md`. Read those first.

**Status:** set by Mathew 2026-11-09. Every design call below is provisional until he playtests it.
**Until launch, `docs/2026-11-22-launch-plan.md` sets the order (Mathew 2026-11-22: feature freeze).** No new mechanics; work the launch blockers L1–L7. The phases below describe the game after launch. The section doors (3.1) are parked (`src/doors.js` `DOORS_ON = false`), and so are rifts (`docs/2026-11-22-rifts-design.md`, draft).

**Read this first.** Every agent (Claude, Gemini, Codex) checks its work against this page. A slice that isn't on this page needs a reason.

## 1. What we're building

**One shared dive a day, for roguelike players, with a lab career that grows for months.**

The run is already good: a seeded daily, items that change how you attack, a boss puzzle, a verified leaderboard. What's missing is everything around the run:
- a reason to come back after the daily is done (career, titles, skins);
- a file that fills up as you play (Archive, Bestiary);
- a second kind of decision inside the run (routes, risky deals);
- enough content that week three still surprises;
- the basics a released game needs (settings, colour-blind support, saves that follow you).

## 2. Principles (these outrank any single slice)

1. **The daily stays fair.** Nothing you unlock makes you stronger in the ranked daily. Unlocks are looks, titles, knowledge and optional harder modes. (Slay the Spire's daily and Wordle work because everyone plays the same game.)
2. **Every dive pays out.** A death on floor 2 still earns career XP and can fill a Bestiary page. No run is wasted. (Hades: every death moves something forward.)
3. **Depth comes from decisions, not stats.** A new system must add a choice the player makes with their thumb or their head. A plain "+X%" is never a feature.
4. **If it happens, you can see it.** Every mechanic has its own shape, sound and timing. Two things that look the same are the same thing.
5. **No hints.** Cards show real numbers. Unfound Archive entries show "?" and nothing else. The player discovers; the game records.
6. **Same day, same picks, same run.** Randomness only comes from `rngFor`. Ranked runs replay on the server. Anything shown on the board is computed from verified runs.
7. **Phone first, one thumb.** Every screen works at 360 px wide with one hand. No emojis; sprites or code-drawn shapes.
8. **The lab's voice.** Clinical, dry, Dr. V's intake forms. No "Tip:", no exclamation marks.
9. **Small playable slices.** Each slice lands with tests, passes `node tools/verify_build.mjs`, and gets a phone playtest target. Never loosen a balance bound to hide a regression.
10. **Borrow, cite, mark provisional.** For a design question, take the answer from a game that solved it, name the game, and let Mathew judge by playing.
11. **Balance by uptime, not by paper strength** (Mathew 2026-11-21). Judge an item by how often a real run is in the state where it pays. An item that only works in a state the player avoids (low hearts, standing still) or that a single hit switches off (full-hearts bonuses) must hit much harder while it's on, or it's never worth picking over always-on items. A save item must not refill on a timer: sustain carries the player through any wait, so a recharging save becomes immortality.

## 3. Where we are (2026-11-09)

| Area | State |
| --- | --- |
| Daily run, 6 floors, floor events, layered boss, endless | built |
| Items (33 offered), levels, reactions, mythics, gun of the day | built; rework slices R2–R5 open |
| Leaderboard, run replay verification, accounts (name claim) | built |
| Archive (reactions, mutations, specimens, guns), streak, share card | built, thin |
| Practice mode, orientation run, autopsy | built; onboarding S8 open |
| Career, XP between runs, titles, skins, achievements | **missing** |
| Bestiary | **missing** |
| Route choice, risky deals, anything to spend | **missing** |
| Biomes, second look for the arena | **missing** |
| Harder modes after a clear | **missing** |
| Settings screen, colour-blind cue, cloud save | **missing** (only mute and reduce-effects switches) |
| Pause, screen transitions, UI sound, a living home and autopsy | **missing** (polish audit 2026-11-11, Phase 0b) |

## 4. The plan

Phases run in order. Inside a phase, slices can run in parallel when they don't touch the same files. Each slice gets a short design doc in `docs/` before code, like the existing ones.

### Phase 0 · Stabilise (finish what's open)

| Slice | What | Done when |
| --- | --- | --- |
| 0.1 Green main | Fix the 10 `draw survives…` failures from dad921a; restamp `SIM_VERSION` | `verify_build.mjs` says ALL GATES PASSED on `main` |
| 0.2 Item rework R2–R5 | Dash verbs, one shape per mechanic, ramps, art (`2026-11-09-item-rework-plan.md`) | that plan's tests |
| 0.3 Featured items (S7) | 3–4 items weighted up each day, so the day has a name (built 2026-11-15, see below) | quality design S7 |
| 0.4 Onboarding (S8) | Orientation teaches the loop; one-time lab notes; autopsy teaches one thing (death lessons built 2026-11-15, see below) | a first-time bot and a first-time human reach floor 3 |
| 0.5 Colour-blind cue | Every element gets a symbol as well as a colour, on boss layers, cards and hit numbers | the boss puzzle is solvable in greyscale (test renders greyscale and checks symbols) |
| 0.6 Diver art | 8-direction diver approved and live (`2026-11-08-art-brief-diver-8dir.md`) | `check_diver.py` passes, Mathew approves |

0.5 sits here because the core puzzle is "match the colour", which shuts out colour-blind players today.

**0.5 built (2026-11-15), waiting on a phone check:**
- `src/elements.js` `ELEMENT_GLYPHS` / `LAYER_GLYPHS`: a layer wears its counter element's symbol (Gemini).
- The symbols are on the boss bar, the HUD layer tiles, the item file's element chip (`dispensary.js` `elementChip`) and every element hit number (`numbers.js` `numberText`: "▲120"; kinetic has none).
- `tests/colourblind.test.js` renders each strain's fight through a canvas with no colour. It reads each layer's symbol off the HUD, finds the one item chip and hit number that wear it, and checks that is the counter element. Strong and resisted hits differ by size, not only colour.
- The symbols are Unicode characters, probably drawn in a system fallback font rather than the pixel fonts. They render in desktop Chrome; check them on a phone.

**0.3 built (2026-11-15, provisional), waiting on a phone playtest:**
- `src/daily.js` `featuredItems(key)`: each day features one common, one rare and one prismatic item, none with a prerequisite. The rare names the day ("Slip Wake day").
- `src/offers.js`: in every reel, pod and reward offer, a featured item is `FEATURE_WEIGHT` (3) times as likely as the other cards of its rarity; rarity odds don't change. Reel 1 always shows one featured item when one fits the reel's rarity and the build, never in place of the only counter or the lean card. Every other item stays possible.
- The briefing's specimen file shows "FEATURED TODAY", the day's name and the three items (icon and name); on a first dive it waits behind SPECIMEN FILE with the layers and reels. Cards carry no featured tag (no hints on cards).
- Borrowed from Slay the Spire's daily modifiers and Balatro's challenge decks. Tests: `tests/featured.test.js`.
- Playtest target: does the day's name change what you go for, and does reel 1's featured card feel like a gift or a nudge?

**0.4 status (2026-11-15):** most of S8 was already built: the orientation tank (`src/tutorial.js`: swim, enemy, dash, hearts, pod, pick, try it), the one-time first-sighting lines (`src/ui/hints.js`) and the newcomer's briefing and autopsy (flow design T2).
- **Built today, provisional:** the autopsy teaches one thing per death. A newcomer killed on floors 2–5 had a blank margin, because the layer lesson waits in the full file. Now Dr. V's margin note gives the one move that beats the killer, e.g. "a lunger glows before it throws itself. step sideways, not back." (`result.js` `DEATH_LESSONS`; `killerOf` now carries the type). Borrowed from Dead Cells (it names the killer) and Hades (one line after each death).
- **Bot gate met:** the random-pick bot reaches floor 3 on 19/20 days, the first-card bot on 20/20 (2026-11-01..20).
- **Not built:** mercy on floors 1–2. The bots don't need it, so it waits on the fresh-human playtest rather than moving balance blind. Also not built: a specimen read in the orientation tank.
- Playtest target: give the game to someone who has never played. Do they reach floor 3, and after a death, can they say what to do differently?

### Phase 0b · Polish pass (feel and front door)

**Detailed design:** `docs/2026-11-11-polish-audit.md` (provisional). It plays every screen against Hades, Dead Cells, Balatro and Vampire Survivors and ranks the gaps for a phone playtester. Mathew (2026-11-11): the menus feel flat, settings are missing, and the board is hard to find; amplify everything, then clean up. It runs alongside Phase 0, because none of it touches the sim, offers or balance. Pause and settings are pulled forward from Phase 6.

| Slice | What | Done when |
| --- | --- | --- |
| P1 Pause | Pause button, auto-pause when the phone sleeps, 3-2-1 resume, a sheet with the build and LEAVE | a paused replay matches an unpaused one; `runTime` stops while paused |
| P2 Settings | Music and SFX volume, haptics, shake, reduce effects, damage numbers, left-handed; the floating ♪ and FX buttons go | every setting reaches its consumer and survives a reload |
| P3 Board doors | The after-dive monitor opens the board; the autopsy gets a tappable placing; a BOARD plate on home | a tester reaches the board from the autopsy in one tap |
| P4 Shutter, press and sound kit | One screen transition, press feedback and UI sounds on every lab button, count-ups | every `src/ui` button goes through `press` (scan test) |
| P5 Living autopsy | The receipt counts up; "terminated by"; a damage-by-item table; the board placing | a tester can say what killed them and which item carried the run |
| P6 Living home | The diver idles and reacts to taps, lights and hum, a suit-issued beat | Mathew's phone call |
| P7 Living intake | The form slides in, ticks fill, the pen follows, ADMITTED slams, the carbon tears off | Mathew's phone call |
| P8 Briefing as a dossier | The briefing in the lab's paper style, with today's top 3 in the empty half | no text under 11 px; the layers stay "?" |
| P9 Cleanup sweep | FL1 binned as FL2 on stats, "1 days", "DOUBLE-CLICK" on a phone, the hidden teaser, one player-facing word per thing | a copy test for the retired words |
| P10 Credits and accessibility basics | Credits, text size, flashing off (pairs with 0.5) | font licences listed; flashing off removes flashes |

Suggested order: P1, then P2 and P3, then P4 and P5, then P6–P8. P9 can go alongside anything, and P10 must land before release.

**Built so far:** P1 (2026-11-11): `src/pause.js`, `src/ui/pause.js`, the pause button and auto-pause in `main.js`. P2 (2026-11-11): `src/settings.js`, `src/ui/settings.js`, the SETTINGS wall panel on home; the floating ♪ and FX buttons are gone. P3 (2026-11-11): the BOARD plate, the after-dive monitor and the autopsy's BOARD button open the board on your row. P4 (2026-11-11): `src/ui/fx.js` (screen shutter, press kit, count-up) and `audio.js` `UI_SOUNDS` / `playUi`; every lab button clicks, every lab screen change runs the shutter. P5 (2026-11-11): the living autopsy: "Terminated by" with the killer's sprite, DAMAGE BY SOURCE in the full file (`src/postmortem.js`, tallied in `main.js`), and the Clearance receipt ticks in and rolls its total. Per-item damage waits on an item id in damage events (a sim change). P6 (2026-11-11): the living home: the diver breathes, turns toward and flinches from a tap on the glass, the strip light flickers, the console glows, the title settles in on the first visit, and a new suit sweeps the tank. The blink, the 8-direction look and the lab hum wait on art and a sound loop. P7 (2026-11-11): the living intake: the form slides in, the arrangement ticks itself line by line (ENTER waits for it), a pen follows the finger, ADMITTED slams with a sound and a buzz, SIGN HERE peels off, and ENTER tears the copy away. P8 (2026-11-11): the briefing is a specimen dossier on the desk (CLASSIFIED stamp, pinned gun card) with today's top three and the streak below, and a stamp sound on open. P9 (2026-11-11): cleanup: an FL1 row on stats, "1 day", "tap twice" in the dispensary, the teaser clear of the paper, "item" on every screen (a copy test holds it; a stage of the run stays "Tier"), and the DEV tab moved off the archive's back button. P10 (2026-11-11): a credits page off settings (`src/ui/credits.js`), a Screen flashes switch (off stops the full-screen white flashes and white kill pops) and Larger paper text (x1.15). Colour-blind symbols stay with ROADMAP 0.5. **All ten polish slices are built; each waits on Mathew's phone playtest.**

**Item pass (2026-11-11, `docs/2026-11-11-item-pass-design.md`, provisional):** Mathew's asks of the day. Kill blasts each get their own verb: Pocket Boom shoves, and Midas gilds foes, which are held, take x2 damage and shatter into shards. Dash cards are as strong as a damage card: Fizzy Legs holds extra dashes, Quake Boots slams where the dash ends, Barnacle Boots cuts, and every dash card's L2 cuts the recharge. Rage Juice enrages for 3 s after a hit, and Battle Scars is new (crit per heart lost). Pact regrows slower. Bloodrush got its chain levels, a boss refresh, a chain ramp, the blade line, afterimages, X cuts, the chain count, a target reticle and a cut sound that climbs with the chain. Each waits on Mathew's phone playtest. **Dash split (2026-11-12):** Fizzy Legs is a plain dash-cooldown card again (-15/24/35%). The held dashes moved to Bubble Bladder (rare; 2/3/3 dashes, L3 also -50% cooldown). Charges show as pips under the diver, refill one at a time, and the dash floor rose to 0.6 s (item-pass doc §11). Waits on the phone playtest. **Low-heart payoffs (2026-11-12, provisional):** Mathew wants them borderline game-breaking, high risk and high reward, past the hard bounds if need be. Desperado Dose (common) now wakes at 3 hearts or fewer, or at half your max hearts once that is more: +200% damage, +60% fire rate, +15% speed at L1. Last Gasp Glory (prismatic, last heart only): +500% damage, +100% fire rate, +50% crit, +1 crit damage, +40% speed, -30% dash cooldown at L1. Borrowed from Slay the Spire's Red Skull and Isaac's Whore of Babylon. The synergy clear ceiling went 0.35 -> 0.45, the median-items bound 10 -> 11, and the maxed-build bound 39 -> 42 levels, all Mathew's call. Waits on the phone playtest. **Drone, gunbots and lasers (2026-11-12):**
- The Healer Drone dives to the diver for each boon (tether, then a pop). Its shield is the bubble sprite, it acts every 6/5/4 s, and its boosts grow with level.
- Mini-Me Maker is now Gunbot Brood: a gunbot every 8/6/5 kills, up to 2/3/4, each firing at your fire rate.
- Needle Nose's lance also sears your target, and owning it leans Deadeye Stance into offers.
- See item-pass doc §12. Waits on the phone playtest.
- **Dash synergy (2026-11-12):** only a dash aimed back at the rift rewinds, so Bloodrush chains and held dashes are never taken over. A rewind after a chain cuts +25% per link and keeps its full i-frames. Shadow Legion keeps at most 3 clones (item-pass doc §13).
- **Drones you can read (2026-11-15):** gunbot hits float their own big mint numbers, with thick tracers and hit flashes. The Healer Drone charges up, dives, tethers, pops and names each boon above the diver, and live boosts show as rings at the feet. Its levels now change what a boost does (both stats from L2, 2 hearts at L3). With Beefcake Gland there is one bubble: the drone regrows it instead of giving a second shield (item-pass doc §14).

### Phase 0c · The loop (Mathew 2026-11-15: top priority, build all of it)

See `docs/2026-11-15-viral-loop-design.md`. The goal: diving in seconds from a link, a moment worth sharing, a dare share with a watchable replay, friends on their own board, and counts that show where the loop leaks. Slices V1–V9, in order:
- **V1** instant start;
- **V2** the dare share;
- **V3** watching a run;
- **V4** the clip;
- **V5** friend labs;
- **V6** banked pods;
- **V7** earned screen layers;
- **V8** one callout at a time;
- **V9** counting the loop.

**Status:** started 2026-11-15. All nine slices (V1–V9) are built (see the design doc's "Built"); V7 (earned screen layers) and V8 (one callout at a time) are UI only. V6 changed the sim (SIM_VERSION restamped) and moved balance a little (numbers in the doc). Before going live, the Worker needs a redeploy and three migrations: `server/migrations/2026-11-15-named.sql` (given names), `2026-11-15-labs.sql` (friend labs) and `2026-11-16-counts.sql` (V9 day counts; read with `GET /admin/counts`). The redeploy also brings `/runs/:id/replay`.

### Phase 1 · The lab career (a reason to come back)

**Detailed design:** `docs/2026-11-09-lab-career-design.md` (receipt lines, level curve, the feat list, suit ramps, data, build slices C1–C6).

**Built so far:** C1 (2026-11-10): `src/career.js` scoring, the result's `eventsWon` / `stats.dashes` / `stats.heartsLost`, `storage.awardDive` and the history backfill. C2 (2026-11-10): the Clearance receipt, level bar and level-up stamp on the autopsy report (`src/ui/result.js` `receiptModel`). C3 (2026-11-10): rank titles and 19 feats (`src/feats.js`), recorded by `storage.awardDive` and named on the receipt. C4 (2026-11-10): 14 suits (`src/suits.js`), the diver's sheets recoloured at load (`assets.js` `applySuit`), `storage.setSuit`. C5 (2026-11-10): the personnel file (`src/ui/career.js`), opened from the plate under the tank; a title and a suit are picked there, and the worn title shows on home. C6 (2026-11-10): the career on the board server (`server/src/career.js`: award on a passed finish, `/me`, `/me/wear`, title and suit on board rows) and `storage.adoptCareer` for a second device. Not deployed: the board is off, and an existing database needs `server/migrations/2026-11-10-career.sql` first. The share card names the worn title beside the subject number (2026-11-10; the card uses a silhouette, so the suit is not shown). Left in Phase 1: nothing; Archive and settings sync (1.5) wait for Phase 2 and 6.

**Naming:** the run already has in-run XP (`src/progression.js`). The career currency is **Clearance**: you earn Clearance points, and they raise your Clearance level. Never call it plain "XP" in code or on screen.

**1.1 Clearance (career XP).** Every dive earns points, shown on the result screen as an itemised lab receipt (Hades' end-of-run tally, Vampire Survivors' results).

| Source | Points |
| --- | --- |
| Each floor reached | 10 (60 at the boss floor) |
| Each boss layer broken | 15 |
| Clearing the day | 50 |
| Each floor event won | 10 |
| Each endless floor | 5, capped at 50 |
| Each first-time discovery (reaction, enemy page, item at L3) | 25 |
| Streak bonus | +2% per streak day, capped at +20% |

- A death on floor 4 pays about 50; a clear about 200.
- The ranked daily pays in full. Practice pays nothing for now (it records no discoveries today), so nobody grinds practice for levels.
- Level `n` needs `100 + 25 × (n − 1)` more points than the last. Level 10 takes about two weeks, level 30 about three months, level 50 about seven.
- Points are computed from the run result by one pure function (`career.js`), and again on the server from the verified run, so a title on the board can't be forged.

**1.2 Titles.** One title shows beside your name on the board, the share card and the home screen (Rocket League and Destiny titles: cheap to make, strong to show).
- **Rank titles** come from Clearance level: Intern (1), Lab Tech (5), Field Diver (10), Senior Diver (20), Containment Lead (35), Chief of the Deep (50).
- **Feat titles** come from doing a thing once: clear without dashing, clear at full hearts, clear with one item family, break all three layers with their counters, a 30-day streak, every Archive tab complete, each boss strain killed 5 times.
- Feats double as the achievement list. The Career screen shows locked feats as "?" until earned (principle 5), except the rank track, which is visible so there's always a next goal.

**1.3 Skins.** Looks only (principle 1). The hero is always the containment-suit diver; skins change the suit, never the character.
- **First set: suit colourways**, made by swapping the mint colour ramp in code. No new art needed. Hazard Orange (level 5), Deep Navy (10), Quarantine Yellow (15), Bone White (20), Gold Leaf (50), plus one colourway per boss strain for killing it 5 times.
- **Second set: patterned suits** (provisional, `docs/2026-11-10-diver-skins-design.md`, slices K1–K5). Themed repaints of the 5-direction diver sheets inside the same silhouette, keeping the visor's shape and reusing the base slots. They are worn through the same `suit` id and picked in a PATTERNS row of the personnel file. K1–K2 built 2026-11-10: the wardrobe suits are issued on the Clearance track and worn in flat fallback colours, and each swaps to its own drawn sheets once they are approved. The art (K3+) waits for 0.6. Final wardrobe (Mathew, 2026-11-10), on the Clearance track in his rank order: GLITCH (C50), CHROME (C40), BONE WHITE (C30), PIT CREW (C25), CIRCUIT (C20), FIELD MEDIC (C15), TAGGED (C10), BURN TEAM (C5). They replace the flat level colourways; the strain colourways stay (design, "The final wardrobe"; mock-up `docs/art-ref/2026-11-10-wardrobe-final-mockup.png`). Not started.
- **Later sets** (need Gemini): dart trails, helmet decals, a death animation, a board name frame.
- The board and share card show your suit, so skins are seen by other players.

**1.4 Career screen.** One screen from home: level bar, title picker, suit picker, feat list, lifetime stats (dives, clears, best floor, kills, favourite item). Layout follows the lab boards (`src/ui/scene.js`).

**1.5 Save that follows you.** Career, Archive and settings sync to the account that already exists for the board (`server/schema.sql` `accounts`). Local first; the server copy wins on conflict for anything computed from verified runs.

Done when: a bot's 30-day history produces the expected level, titles and skins; the result screen shows the receipt; a forged local level doesn't show on the board.

### Phase 2 · The lab file (Archive and Bestiary)

Borrowed from the Hades codex and Monster Hunter's hunter notes: **pages fill in as you do the thing**, and the detail is the reward.

**2.1 Bestiary (new tab).** One page per enemy (swarmer, runner, lunger, marked, spitter, eel, puffer) and per boss strain (7). Each page has three stages:

| Stage | Unlocks at | Shows |
| --- | --- | --- |
| Sighted | first seen | sprite, name |
| Studied | 25 kills (boss: 1 kill) | how it moves and attacks, in the lab's voice |
| Dissected | 250 kills (boss: 5 kills) | real numbers: health, speed, which floor it arrives on; for bosses, each attack and each mutation met |

Unseen pages are "?" (principle 5). Each stage pays Clearance (1.1).

**2.1 built (2026-11-15), provisional, waiting on a phone check:**
- The Archive's specimens tab reads "bestiary". It holds the seven enemies, then the seven bosses. The tab key stays `specimens`, so saves and feats are unchanged.
- Kills per enemy type are counted from the frames (`postmortem.js` tally) and saved on each dive as `killsByType` (`storage.js`). This is not a sim change.
- Stages, thresholds and lab-voice habits live in `src/ui/archive.js` (`STAGES`, `STUDY_AT`, `HABITS`). An enemy is sighted at its first kill, not on first sight; dives filed before this slice carry no counts.
- Every found jar shows the real thing: an item's icon, a reaction's two items, a creature's idle frame, a gun. The open tag shows it large. Battle Scars' icon landed from Gemini on 2026-11-15, so every item has its art.
- Not done: stage Clearance pay, enemy arrival floors, bosses' attacks and mutations met.

**2.2 Archive pages get depth.** Today a jar is found or not found. Each found page gains:
- times taken, highest level reached, best run with it;
- for reactions: times fired, the first day you found it;
- for guns: dives, clears and best floor with that gun.

**2.2 built (2026-11-15), provisional:** a found tag carries a record line from saved dives (`archive.js` `pageRecord`): items "taken on 3 dives · best L3 · deepest 6/6 +2", reactions "fired on 1 dive · deepest …", guns "issued 2 dives · 1 clear · deepest …". Each dive now saves its item levels (`storage.js` `levels`); dives filed before this show no best level. Not done: times a reaction fired within a dive (only whether it fired is saved), and syncing the counts to the server (1.5).

**2.3 New Archive tabs.** Floor events (seen, won, best), daily mutations met, and Dr. V's notes: short lore entries unlocked by milestones (first clear, each strain's first kill, level marks).

**2.3 started (2026-11-15), provisional: the events tab.** The Archive has a fifth tape, "events": one jar per floor event (10). An event is met the first dive one ends, won or failed. Its tag gives the lab's one-line rule, "won X of Y" and the deepest floor won. Each event wears the sprite it uses in the fight; No Dash, Untouched and Close Call have none and show the blob. Counted from the frames (`postmortem.js` tally, saved as `eventsByType`), not by the sim; dives filed before this count nothing.

**2.3 finished (2026-11-15), provisional:**
- **Daily mutations met** (shown as "variants", since players never read "mutation") live on each boss's Bestiary page: "variants met 2 of 4: TWIN CHARGE, IRON RAIN". A mutation is met on a dive that reached the boss floor that day. It is worked out from the day key (`bosses.js` `mutationForDay`), so nothing new is saved and old dives count too. Unmet mutations are never named.
- **Dr. Vey's notes** are a sixth tape, "notes": 15 entries in her hand (dry, lowercase; dose bible §1).
  - Each is written on the first dive that meets its milestone: first dive, deck 3, reaching the boss, first clear, each strain's first kill (7), below six, 10 dives, 7 days running, 30 dives (`archive.js` `VEY_NOTES`).
  - All come from saved dives, so old dives count. Each jar shows her ID photo from the intercom.
  - Borrowed from the Hades codex and Hollow Knight's lore tablets.
  - The copy is a draft for the copy pass. Clearance level marks were left out, because the history doesn't date them.
- The six tapes are tighter (12px, 4px gaps) to fit a 375px phone.

**2.4 Completion.** Each tab shows a count ("14 of 33"). Full tabs grant feat titles (1.2). The home screen shows total completion.

Done when: kill and pick counts persist and sync; every page has all its stages written; a test proves no unfound entry leaks a name or number.

### Phase 3 · Decisions inside the run

Today the only choice is the 3-card reel. Roguelike players expect a risk-or-reward choice on most floors.

**3.1 Section doors.** After each reel, choose one of two seeded next floors, each showing its hazard and its reward: "Flooded: faster foes, one extra pod" or "Vents: breach spawns, a rarer reel" (Hades doors, the Slay the Spire map). Both doors are the same for everyone that day, so the daily stays fair and the route becomes something to compare on the board.

**3.1 parked (2026-11-22, Mathew: "the screen that's redundant"):** the game skips the doors (`DOORS_ON = false`); code and pure tests kept, game tests skipped. Their power is given back without the screen: reels 2-4 are one rarity up (`daily.js` `REELS_UP`; 540 synergy runs: doors on 31.5% clears / 171.75 s median clear, doors off 22.0% / 169.35 s under the 170 s floor, with the tune 22.4% / 171.35 s). Was: **3.1 built (2026-11-16), provisional** (`docs/2026-11-16-section-doors-design.md`):
- After reels 1-4, two seeded doors lead to the next depth: FLOODED (foes +20% speed, +1 pod), VENTS (a breach every 3.5 s on top of the stream, the next reel one rarity up) or QUIET (neither). The pair is the same for everyone that day; the boss floor has no doors.
- `src/doors.js`, the `"door"` game state and `game.takeDoor(i)` (a logged action), the door screen `src/ui/doors.js`, the door named on the floor card, `result.doors`. Tests: `tests/doors.test.js`.
- Bots take door 0 (a seeded random door) unless a strategy has a `door` policy. SIM_VERSION restamped; the board Worker needs a redeploy with it.
- Not built: doors on the board (comparing routes), door art, the biome looks (Phase 4.1).

**Floor-end visit (2026-11-19), provisional** (`docs/2026-11-19-floor-end-visit-design.md`): playtest "too many choice screens between floors". A floor's banked pods and its reel open as rolls of one dispenser visit (Brotato's queued level-ups): one push-in, one pull-back, a "ROLL 2 OF 4" plate. UI only; the doors stay their own screen.

**Item tuning pass and readable numbers (2026-11-19), provisional** (`docs/2026-11-19-item-tuning-and-readable-numbers.md`): Mathew's item-by-item playtest notes. Weak items were buffed and stand-still items now brace you. Toxin and rupture fill faster on grunts. Desperado scales with every missing heart. Cards turn "% damage" into the damage you'd deal now, lead with a before → after line, and the dispenser shows the diver's own numbers.

**3.2 Contaminated doses.** Once or twice a run, a reel slot holds a contaminated dose: a strong effect with a real cost, such as a mythic-tier effect for one max heart, or a level-3 card that locks your dash for a floor (Isaac's devil deals, Hades' Chaos boons). Always shown with real numbers.

**3.2 built (2026-11-16), provisional, waiting on a phone playtest** (`docs/2026-11-16-contaminated-doses-design.md`):
- One or two reels a day (2-5, seeded) carry one CONTAMINATED card: it arrives at level 3, for -1 max heart for the rest of the run or no dash on the next depth (reel 5 always costs a heart). Never on a mythic reel, never a card the reel would max anyway; a reroll redraws it.
- `src/doses.js`, `game.reelDose`, `world.taintHp` / `world.dashLockTier`, `result.doses`. The card wears red hazard stripes and its file states the cost; the depth card says NO DASH. No new logged action. Tests: `tests/doses.test.js`.
- The bots take a dose when their normal pick lands on it (16 doses over 62 October runs). SIM_VERSION restamped; the board Worker needs a redeploy with it.
- Not checked on screen: the dispensary's stripes and cost line (the browser pane was hidden, which pauses the machine's animation); code tests only.

**3.3 Something to spend.** A mid-run stop after floor 3 where you spend what the run gave you: trade a heart for a reroll charge, trade a reroll for a heal, or scrap an item for one level on another. No new currency unless playtests ask for one.

**3.3 built (2026-11-22), provisional, waiting on a phone playtest** (`docs/2026-11-22-supply-locker-design.md`):
- No stop and no new screen (Mathew: "we need fluidity"): depth 3's reel takes the trades on the machine. Out of rerolls, FLUSH pulls once more for 1 heart (BLOOD FOR A ROLL); a lit refill light turns into 1 heart (ROLL FOR A PATCH). Once each a run.
- SCRAP is not built: the machine's three cradles can't show "pick two of your items". It waits on playtests.
- `src/locker.js`, `game.patch()` (logged), `game.trades` / `result.trades`. The synergy bot uses both (62 October runs: 15 patches, 6 blood rolls). Tests: `tests/locker.test.js`. SIM_VERSION restamped; the board Worker needs a redeploy with it.
- Also: the dispenser's diver stat plate is bigger, brass-framed, with gold numbers.

Each of these changes offers or spawns, so each goes behind the balance gates and gets its own retune entry in the `src/waves.js` ledger.

Done when: the synergy bot uses each choice; the balance test passes without loosened bounds; a playtester can say why they picked a door.

### Phase 3b · Score, chain and the board (Mathew 2026-11-16: the game feels stale, the board underwhelming)

S1 sim side built 2026-11-16 (`src/score.js`: depth-driven progress, a chain multiplier to x4, mastery, a stall clock on boss floors; `result.score`; bot evidence in the design doc §3.1). The fight HUD (chain vial, score, stage, timer, +points off big kills, stage-up and break sounds and buzz) is built with a code-drawn vial; S1 stays open until the A1 gauge art is approved. Mathew chose TODAY ranked by score. S2 (the autopsy's score tally: ledger, nixie total, NEW BEST burn, personal bests in the history) is built with Gemini's art wired. S3 (the board ranked by score on the server, the verifier replaying each score, the debrief's histogram and rival tag, riveted row plates) is built with Gemini's A5 wired; it needs the `2026-11-16-score.sql` migration and a Worker deploy. S4 (a row's run file, the stat tabs, records on MINE) is built with Gemini's A6 wired, on the same deploy. S5's design doc is written (`docs/2026-11-16-daily-rule-design.md`, draft): one run-wide rule a day, built in slices R1–R4. R1 is built (2026-11-19, provisional): the rule pool with SWARM, LONG CHAIN and NO REROLLS; HEAVY failed the balance gates and is out (design doc, "R1 built"). R2 is built as text (briefing line, board title, ledger header; 2026-11-19), so R1 and R2 can ship together at a rollover. The A8 stamps and the share card stamp wait for Gemini. R3 is built (2026-11-21): OVERCLOCK, THIN AIR and FRAGILE CHAIN joined the pool; VOLATILE, CONTAMINATED and DRY failed the gates and wait out of the pool. R4 is built: MINE shows a best score per rule once dived twice. Design: `docs/2026-11-16-score-and-board-design.md` (research, the "complete" bar, slices S1-S5) and its art brief `docs/2026-11-16-art-brief-score-and-board.md` (Gemini: chain gauge, nixie digits, ledger, burn, board pieces, run file). A chain multiplier and a score in the sim, a Balatro-style tally, a board ranked by score with your percentile, a rival line, tappable run files and stat tabs, then a daily rule. Each slice is done only when its art is drawn and approved, not code-drawn.

### Phase 4 · Breadth (week three still surprises)

Ordered by surprise per unit of work:
1. **Biomes.** Three looks with one rule each (flooded: currents push you; dark: short sight, glowing foes; vents: timed steam lanes). They are what the section doors (3.1) lead to. Needs floor art from Gemini.
2. **Boss mutations and attacks.** More daily twists on the 7 strains before any new strain. A retune landed 2026-11-15 (`docs/2026-11-15-boss-retune-design.md`): tells and pauses shorten each layer, boss shots are bigger and led, and the week's bosses are within 50-75% bot kill rate. **Harder bosses (2026-11-15, `docs/2026-11-15-harder-bosses-design.md`, provisional):** bosses are now measured by player skill (`tools/boss_skill.mjs`: ace, gamer, casual reaction times). Later layers warn faster and hit for one more heart, and the stall clock starts at 45 s and also shortens warnings. Boss kill rate: casual 5%, gamer 36%, ace 36% (was 42/63/61%). Open, Mathew's call: sustain builds out-heal Prism Core and Pyroclast.
3. **Enemies.** From 7 to about 12, each a new movement problem (a shielded foe you must flank, a splitter, a healer you must reach first).
4. **Items.** From 33 to about 45, one at a time, each a new way of moving to attack, each passing the item rework plan's rules.
5. **Guns.** One or two more daily guns once the item shapes are done.

Every new enemy, boss attack and item gets its Bestiary or Archive page in the same slice.

### Phase 5 · Mastery (after the clear)

**5.1 Hazard levels.** After your first clear, practice mode offers Hazard 1–10: stacked modifiers such as faster foes, fewer pods and a mutated boss (Hades' Heat, Slay the Spire's Ascension). Each level cleared is a feat (1.2).

**5.2 Weekly Breach.** One fixed hard run per week with its own board, at a set Hazard level with a twist (one item family only, or no rerolls). The daily board stays one clean mode.

**5.3 Records.** Personal bests per gun and per boss strain, shown on the Career screen.
Pulled forward for playtests (2026-11-10, `docs/2026-11-10-board-views-design.md`): the board page has TODAY, ALL TIME (each player's best run, `GET /board/all-time`, `/players/:name/best`) and MINE (this device's dives, best first). Per-gun and per-strain bests are still open.

### Phase 6 · Ship basics

- **Settings screen:** music and effects volume, haptics, reduced motion, colour-blind symbols always on, left-handed layout. Pulled forward as Phase 0b P2 (with pause, P1); what stays here is syncing settings to the account (1.5).
- **Install and offline:** installable to the home screen; the daily plays offline and uploads the run later. Art is cached per build since 2026-11-15 (`assets.js` `bustFor`); the service worker is still open (`docs/2026-11-15-game-audit.md`).
- **Performance:** steady frame rate on a mid-range phone in a floor-5 surge (`src/render/perf.js` budget test).
- **Replay storage (Mathew 2026-11-19, parked until more players join):** keep replays only for the day's top 3 runs. Every run still uploads its chunks so the verifier can replay it; once the day is closed and verified, the chunks of runs outside the top 3 are deleted. Today every counted run keeps gzipped chunks for `REPLAY_DAYS` (7) and rejected runs lose theirs (`server/src/admin.js`). Cost: a row's run file and a shared replay link work only for the top 3.
- **What's new (Mathew 2026-11-19, built; 2026-11-20 changed to a button):** a "what's new" tag on the home wall opens the patch notes and wears a NEW stamp while an update is unread; it never pops up. Settings has a link too (`src/patch-notes.js`, `src/ui/whats-new.js`). Each release adds an entry with the code it describes (release design §5).
- **Funnel numbers:** how many first-time players finish orientation, reach floor 3, come back on day 2 and day 7. No personal data.
- **Accessibility pass:** text size, contrast, screen-shake switch. Text size, flashing and the shake switch go first in Phase 0b (P2, P10).

## 5. How agents use this page

1. Before starting work, find your slice here. If it isn't here, say why it matters in your design doc and add it.
2. Write a short design doc for the slice first (`docs/YYYY-MM-DD-<slice>-design.md`): what it borrows and from which game, the numbers, the tests.
3. Check the slice against section 2. If it breaks a principle, redesign it; don't argue the principle away.
4. When the slice lands, update the tables on this page and add a line to `docs/agent-handoff.md`.
5. **Make it reviewable without playing (Mathew, 2026-11-10).** Any slice that changes what a screen shows adds or updates a view in `tools/review-views.mjs` and its renderer in `tools/review.js`. `review.html` then shows every view drawn by the game's own code on fixture data. To hand Mathew a page: run `node tools/serve.mjs`, then `node tools/review_shots.mjs <dir>` (headless Chrome screenshots at phone size) and `node tools/review_page.mjs <dir> <out.html>`, and publish that file. Put any rough edge you can see in the view's `flag`.
6. Code agents build; Gemini draws from a written brief with a checker; nobody ships art that hasn't passed its checker and Mathew's eye.

## 6. Calls made here that Mathew should playtest or overrule

- Career points are called Clearance, not XP.
- Practice pays nothing for now.
- Skins are suit colourways first (code-made), other cosmetics later.
- Patterned suits are repaints inside the diver's silhouette, never stats; the visor keeps its shape but may change colour; a skin and a colourway are one choice; each suit is built on its own idea (logo, pattern, material, livery, light, paint).
- Feat titles are hidden until earned; rank titles are visible.
- Hazard levels live in practice and a weekly board, never the daily.
- Section doors are the same two doors for everyone each day.
- No spendable currency until playtests ask for one.
- Pausing is allowed in the ranked daily: the ranked time is simulation time, so a pause changes nothing (Spelunky 2's daily allows it).
- After the dive, the home monitor opens the board, not personal stats.
- Player-facing words: **item** (not mutation) and **floor** (not tier).
