# Score, chain and a board worth opening

**Update 2026-11-18 (Mathew):** getting further must always beat scoring more kills, as the round does in Call of Duty Zombies. Progress is now a ladder: rung r pays `RUNG x r` (10000), and kills plus mastery are capped below the next rung (`src/score.js`). A floor survived under its kill quota (5 daily, 15 endless) climbs no rung. Provisional. This replaces the progress weights in §3.1 and the bound on combat's share of the total.

**Status:** S1 sim side built 2026-11-16 (score, chain, stall clock; §3.1). The HUD, tally and board wait on art. Mathew chose to rank TODAY by score (2026-11-16).

Mathew (2026-11-16): the game feels stale, and the leaderboard feels underwhelming. Players need more to chase in a run and more to compare after it. Everything has to look and feel finished, with proper sprites and animation from the art pipeline, not generic code or Python-drawn art.

## 1. What the research says makes this feel complete

Each point below is backed by at least one cited source and borrowed from a game that solved the problem. Sources are at the end.

1. **A combo is a performance, not just a number.** Devil May Cry ranks your play in real time, in big type. Hi-Fi Rush's meter climbs with good play and drops about half a rank when you're hit; it doesn't reset to zero.
   - What we take: getting hit costs part of the chain, never all of it.
   - The rank has to be seen and heard, not just counted.
2. **Juice turns arithmetic into fireworks.** Balatro's engine is mostly addition and multiplication. The feel comes from layering on every score event:
   - a tally sound for each step;
   - animated numbers;
   - screen shake that grows with the score, so you feel a big hand before you read it;
   - the score "catching fire" when you beat the target. Its creator says the fire is the feature he is proudest of.

   What we take: the end-of-run tally gets the same layers.
3. **A board is compelling when you can watch it.** Devil Daggers keeps the best run of every player, so anyone can watch a top run. It later added replay scrubbing and stats and graphs. Watching a run you'll never reach is part of the draw.
   - We already have replays (viral loop V3), but the board doesn't show them.
4. **An absolute rank discourages most players.** Gamification research, and platform advice from Facebook and others, finds that a global top-N motivates the top 5–10% and demoralises the rest.
   - What works for everyone else: percentiles, small boards and friends.
   - A friend passing your score is a reason to come back.
5. **A daily board alone is disposable.** One daily-game developer saw players change how they played once a permanent tally sat beside the daily board.
   - What we take: personal bests and lifetime records next to TODAY.

## 2. What "complete" means here (the bar for every slice)

A slice is done only when all of these hold. Today's slices end at "code plus tests", and that's why they feel thin.

| Part | Done when |
| --- | --- |
| Art | Every new on-screen element has drawn art from the Gemini pipeline. It passes its checker (size, binary alpha, palette, frame count) and Mathew approves it. Code-drawn shapes are placeholders only and never ship as final. |
| Animation | Every state change animates: appear, idle, rise, break, leave. A reduced-motion version exists. |
| Sound | Every event has a sound, and a run of repeated events climbs in pitch (as Bloodrush's cut already does). |
| Haptics | Big moments buzz once: a stage up, a chain break, a new best. |
| Numbers | Every number on screen is the sim's real number (no hints). |
| Edges | It reads correctly on: day 1 with no history, offline, no friends, a tie, a run abandoned at the boss, and a 375 px phone. |
| Review | A view in `tools/review-views.mjs` for each new screen, and a phone playtest target. |

## 3. The design (provisional)

### 3.1 Score and chain (in the sim, so the board can trust it)

**Built (sim only), 2026-11-16:** `src/score.js`, wired in `world.js` and `combat.js`. `result.score` is the breakdown. Tests are in `tests/score.test.js`, and `tools/score_report.mjs` prints the balance picture. The HUD, tally and board aren't built yet; they wait on art (§4).

Mathew's bar (2026-11-16): depth drives the score. A low-damage build that stalls on the boss must not pay, nor a dodge build that pushes deep with few kills. It has to reward every level of player.

**The score has three parts**, each bounded so no single way of playing can farm it:

| Part | What earns it | Points |
| --- | --- | --- |
| Progress (the backbone) | each depth survived (its clock ran out; reaching a depth isn't surviving it) | 2,500 |
| | each boss layer broken | 3,000 |
| | the clear | 6,000 |
| | each endless floor | 2,500 |
| | each endless boss | 6,000 |
| Combat | each kill: its base × the chain multiplier. Bases: swarmer and runner 10, lunger and spitter 15, eel 20, puffer 25, marked 40. The boss scores 0 as a kill; it scores through layers and the clear. | |
| Mastery | each floor survived without losing a heart | 1,000 |
| | each floor event won | 800 |
| | boss speed: per second under par (the stall clock) | 100 |

**Chain.**
- Each kill adds 1 to the chain and refreshes a 2.5 s timer.
- The multiplier climbs in stages: x1 → x1.5 → x2 → x2.5 → x3 → x4, one stage every 20 kills.
- If the timer runs out, you drop one stage. If a hit costs a heart, you keep half your stages, rounded down. It's never a full reset (Hi-Fi Rush).
- I cut the first draft's x8 top and 12-kill stages: every bot reached x8, so it measured nothing, and combat came out at 60–80% of the score.

**Stall clock.** On a boss floor, once the floor runs past par (the floor clock plus its grace), kills there halve in value every 15 s. Kiting a boss to farm its adds stops paying within a minute. Boss speed pays the other way: each second under par is worth 100.

**Fair.**
- The score is worked out in the sim from frames, so the same day and the same inputs give the same score.
- The board's replay recomputes it, so it can't be forged. A test replays a run and gets the same breakdown.
- The stall clock uses `dmath.pow`, like the rest of the sim.

**Evidence** (`node tools/score_report.mjs 28 2`: 28 days × 2 seeds per profile, after the Rupture and Toxin buff):

| Profile | Clear | Score p50 | Progress / combat / mastery | Best multiplier |
| --- | --- | --- | --- | --- |
| ace | 38% | 35.5k | 55 / 35 / 11% | x4 |
| gamer | 27% | 36.7k | 52 / 37 / 13% | x4 |
| casual | 14% | 26.5k | 59 / 27 / 14% | x4 |
| stall (defence and dash cards only, gamer skill) | 4% | 10.9k | 71 / 9 / 21% | x1 |
| dodge (mobility and defence only, ace skill) | 4% | 11.5k | 67 / 10 / 20% | x1.5 |

- **Depth decides most days.** Median score for runs that ended in each band: d2 3.1k, d3 7.6k, d4 11.9k, d5 22.4k, boss 30.9k, endless 154k.
  - A run one band further wins this often: 100% at d3 over d2 and d4 over d3, 93% at d5 over d4, 94% at the boss over d5, and 100% at endless over the boss.
  - So a great shallow run can sometimes beat a poor deeper one, but not often.
- **The exploits lose at their own depth.** At the boss, the stall build scores a median 20.0k and the dodge build 22.2k, against 30.9k for fair runs there; at d5 it is 13.9k and 14.3k against 22.4k.
  - The one edge is death on d2 (3.9k against 3.1k, 9 fair runs). That comes from a clean depth 1, which is real play.
- **Every level gets something.** Casual runs earn more of their score from progress and mastery, so a player who dives carefully still climbs. The chain is where aces pull away.
- **Watch:** endless is about 5× the boss band. That's depth, which is the point, but if endless runs crowd the top of the board, cut `endlessFloor` before touching anything else.

**On screen in the fight** (built 2026-11-16 with a code-drawn vial; review view `chain-hud`):
- In the left column under the event tracker:
  - the chain vial, filling toward the next stage;
  - the run's score;
  - the stage ("x2.5") in a warm colour that brightens stage by stage;
  - the chain timer draining under them.
- Placement: arcade games keep the score and its multiplier in a fixed corner (Geometry Wars, Devil May Cry's rank). The top right is taken by the buttons and the boss bar.
- A stage up pops the stage, rings a ping a step higher per stage, and buzzes once.
- A hit that breaks stages shakes the vial, flashes it red, cracks and buzzes. A quiet timer drop makes no sound.
- Kills worth 30 points or more float `+points` in the stage's colour. That's a special at x2 or a swarmer at x3, which keeps the swarm readable. The damage-numbers setting and reduce effects hide them.

### 3.2 The tally (end of run, Balatro's layers)

The autopsy gets a ledger, in this order:
1. kills × multiplier;
2. each bonus line;
3. the total, rolling up on nixie-tube digits.

Each line ticks with a rising tally sound, and the shake grows with the total. A new personal best sets the total "burning", the lab's version of Balatro's flame, and stamps NEW BEST.

**Built 2026-11-16 (provisional)** in `src/ui/tally.js`, as one step of the autopsy's existing reveal (no new screen). Review views: `tally-death` and `tally-best`.
- **Lines**, at most six for the ledger's six ruled rows. An empty mastery line is left off, and the lines add up to the total (tested).
  - DEPTH: depths survived, layers broken, contained.
  - ENDLESS: floors and bosses.
  - KILLS: the count and the best multiplier.
  - CLEAN FLOORS, EVENTS WON, BOSS SPEED.
- **Total:** eight nixie tubes on the ledger's rail, right-aligned, with unlit tubes as padding. Past eight digits the commas go.
- **The roll:** the total rolls up after the lines tick in. The paper then shakes by about log10(total) − 2 px (1 to 5), and the phone buzzes.
- **Best:**
  - Each history record now keeps `score` and `bestChain`.
  - A new best stamps NEW BEST, plays the stamp sound, and burns: blue fire ignites, then loops behind the tubes.
  - With nothing on file the paper says FIRST SCORE ON FILE. Otherwise it shows the personal best, or OLD BEST under a new one.
- **Reduced motion and tap-to-skip** land the finished ledger at once.

### 3.3 The board (S3, S4)

- **Ranking:** TODAY ranks by score. Depth and time still show on each row.
  - Decided by Mathew (2026-11-16): rank by score. Depth still drives the score (§3.1).
- **Your percentile:** "you beat 72% of divers today", over a small histogram of today's scores with your bar lit.
- **Rival line:** "Kelp_Queen is 340 ahead". It names the player just above you, or the friend just above you once you have a lab.
- **Built (S3, 2026-11-16, provisional):**
  - **Server.** `runs.score` (migration `server/migrations/2026-11-16-score.sql`). Checkpoints send the score so far (`breakdown(world).total`), and the finish sends `result.score.total`. The board, rank, player, all-time and admin views order by score, then tier, killed and tiebreak. A run from before the score (NULL) sorts under every scored run.
  - **Replay recompute.** `tools/verify-board.mjs` replays each top run and checks its score exactly: a finished run's `result.score.total`, or `breakdown(world).total` at an abandoned run's last chunk. A forged score is a mismatch ("score X != Y") and goes to review. Sims from before `score.js`, and runs stored without a score, skip the check.
  - **Rank.** `/days/:day/rank` takes an optional `score`, and also answers `histogram` (12 bins from 0 to the day's best, with your bin) and `rival` (the lowest run still above you, with the gap).
  - **Rows.** Riveted plates (A5 `row.png`; yours is `row_you.png`). The placing sits in the socket, with gold, silver and copper tags for the top three. Then the suit, name and title, and the score over its depth and time.
  - **Debrief.** Under the placing, a small CRT shows today's histogram with your band in amber under YOU (Opus Magnum's histograms). A paper tag names your rival: "Kelp_Queen is 340 ahead", "X is just ahead" on a tied score, or "top of the board".
  - These are the existing debrief rank slot and board list. No new screen.
  - Review views: `board`, `result-score-rank`.
  - The friend-just-above rival waits for labs to carry a score.
- **Built (S4, 2026-11-16, provisional):**
  - **Run file.** A row with a run (`runId` now on every daily row) opens a specimen file over the board (A6 `run_file.png`; no new screen). It shows name, title and suit, the build at its levels, and the route: doors as chips, doses in red at the reel they were paid. Then the ledger (the S2 tally's lines) and score, best chain, kills, the killer, and WATCH. The client fetches the replay and replays it headless on this build (`readRunFile`), which reads the route, ledger and killer. A run from an older build shows only its row's numbers. Today's runs stay sealed until your own dive is filed (Wordle; the watch rule already does this). Spelunky 2's daily and Trackmania's ghosts both open the run behind a row.
  - **Stat tabs.** Filing tabs over TODAY's list (`stat_tab.png`, `stat_tab_on.png`): SCORE, CHAIN, KILLS, CLEAR (fastest boss kill), DEEP (the old depth order). `/days/:day/board?by=` orders by the stat, and ties share a place. Each row's big number becomes the stat, with its score under it. Your row pins only when it is in that list. Spelunky 2 and Trackmania keep one board per stat. Kills and best chain are stored at checkpoint and finish (`runs.best_chain`, in the S3 migration file), and the verifier replays them too.
  - **Records on MINE.** A best for each stat tab, the last 14 days' scores as bars on the histogram CRT, and lifetime totals (dives, kills, contained) from the history, which is never trimmed. Each dive's line carries its score. Hades' and Spelunky's journals keep the same per-stat bests.
  - Review views: `run-file`, `board-stats`, `board-mine`.
- **Tap a row to open their run file:**
  - build (item icons at their levels);
  - doors taken and doses paid;
  - best chain;
  - killer;
  - score ledger;
  - WATCH, which plays the replay.
- **Stat tabs beside TODAY:** SCORE, CHAIN (best chain), KILLS, CLEAR (fastest), DEEPEST (endless).
- **Records on your MINE tab:**
  - personal bests for each stat;
  - a 14-day score line;
  - a lifetime dive tally that never resets.

### 3.4 The daily rule (S5, after the board)

One run-wide rule a day, shown on the briefing (Slay the Spire's daily modifiers). For example:
- "foes burst on death";
- "no pods, double reels";
- "twice the fire rate, twice the foe health".

Featured items name the day; the rule makes it play differently. This one is a design of its own, and it goes in a separate doc.

**Written 2026-11-16 (draft, provisional): `docs/2026-11-16-daily-rule-design.md`.**
- It specifies one rule a day from a first pool of ten, each a single existing sim lever: VOLATILE, SWARM, HEAVY, DRY, OVERCLOCK, THIN AIR, CONTAMINATED, LONG CHAIN, FRAGILE CHAIN, NO REROLLS.
- Clash and no-repeat filters, plus a quiet day once a week.
- The rule is shown on the briefing, the board title and the ledger header. There's no HUD element and no new screen.
- Per-rule balance gates.
- Build slices R1–R4 and rule-stamp art (A8).

### 3.5 The boss strip (built 2026-11-16, provisional)

Mathew (2026-11-16): the boss bar and the discovered-layer tiles ran opposite ways, both felt thin, and the UI mustn't fill up with more panels.

- **One row, not two.** The three layer frames sit in the HUD's top right.
  - On depths 1–5 they're the intel tiles.
  - When the boss arrives, the same frames fill with its health. What you learned is what you now break.
- **One direction.** The first layer is the rightmost frame, and the strip empties right to left, like any health bar.
- **Reads you can see.**
  - A strong read glows the layer's colour.
  - A resisted read hatches grey over the frame, before the boss and during it.
- **Live.**
  - The damage ghost trails red behind the active fill.
  - A glint sweeps the active fill, and its border pulses.
  - A broken layer shows a crack, and its frame flashes white on the break beat.
- It also frees the row under the strip, where the old bar ran into the chain readout.
- Hollow Knight and Hades keep a single boss bar; Monster Hunter puts weak-point icons on the monster's readout rather than in a second panel.
- Art: brief A7. Review view: `boss-strip`.

## 4. Build slices

Each slice lands with tests, `verify_build`, a review view and a phone target. It's done only once its art is approved (§2).

| Slice | What | Art it waits on (see the brief) |
| --- | --- | --- |
| S1 Chain and score | sim, `result.score`, the HUD gauge, points floating off kills, stage-up and break sounds. **Code built 2026-11-16; open until A1 is drawn and approved.** | A1 chain gauge |
| S2 Tally | the autopsy ledger, count-up, shake, burn on a new best. **Built 2026-11-16 with Gemini's A2–A4 wired; waits on Mathew's eye.** | A2, A3 ledger plate, A4 burn |
| S3 Board, part 1 | score on the server (migration, replay recompute), percentile and histogram, the rival line. **Built 2026-11-16 with Gemini's A5 wired; waits on Mathew's eye, a Worker deploy and the migration.** | A5 board row and frames |
| S4 Board, part 2 | the run file from a row, the stat tabs, records on MINE. **Built 2026-11-16 with Gemini's A6 and stat tabs wired; waits on Mathew's eye and the same deploy as S3.** | A5, A6 run-file card |
| S5 Daily rule | its own design doc first. **Doc written 2026-11-16 (`docs/2026-11-16-daily-rule-design.md`); its build slices R1–R4 follow from it.** | A8 rule stamps (for R2) |

The code can land ahead of its art behind the art hooks (`assets/manifest.json`), drawn by the code placeholder. The slice stays open until the art is approved.

## 5. Sources

- [Style Meters and Play Aesthetics in Death of a Wish (Game Developer)](https://www.gamedeveloper.com/design/style-meters-and-play-aesthetics-in-death-of-a-wish)
- [Combo Euphoria: Designing for the Joy of Momentum](https://gamedesign.hongmoe.com/?p=143)
- [Hi-Fi Rush review (Wccftech)](https://wccftech.com/review/hi-fi-rush-stealing-the-show-with-style-sss/)
- [Balatro's creator on its most satisfying feature (GamesRadar)](https://gamesradar.com/games/roguelike/after-winning-big-at-the-game-awards-and-taking-hours-of-our-time-in-2024-balatro-creator-reveals-their-most-productive-night-resulted-in-one-of-the-games-most-satisfying-features)
- [Balatro: juicy feedback (Blake Crosley design guide)](https://blakecrosley.com/guides/design/balatro)
- [Why winning feels so good: reward design from arcades to Balatro (PSU)](https://www.psu.com/news/why-winning-feels-so-good-reward-design-from-arcades-to-balatro/)
- [Devil Daggers world record and replays (PC Gamer)](https://pcgamer.com/the-world-record-devil-daggers-run-is-still-under-15-minutes)
- [Devil Daggers 5-year update: replay scrubbing, stats and graphs (GOG)](https://www.gog.com/forum/devil_daggers/5_year_anniversary_qol_update)
- [How to design effective leaderboards (Yu-kai Chou)](https://yukaichou.com/advanced-gamification/how-to-design-effective-leaderboards-boosting-motivation-and-engagement/)
- [How leaderboards impact player retention (Adrian Crook)](https://adriancrook.com/?p=7970)
- [Building social games (Facebook developer docs)](https://developers.facebook.com/documentation/games/retain/building-social-games)
- [A permanent daily-wins tally changed how people play (Product Hunt)](https://www.producthunt.com/p/graze-edge-rush/i-added-a-permanent-daily-wins-tally-to-my-game-and-it-changed-how-people-play)
