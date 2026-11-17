# Score, chain and a board worth opening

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

**On screen in the fight:**
- the chain gauge (art), with the stage stamped beside it when you climb;
- `+points` floating off big kills (code type);
- a break animation and sound when the stage falls.

### 3.2 The tally (end of run, Balatro's layers)

The autopsy gets a ledger, in this order:
1. kills × multiplier;
2. each bonus line;
3. the total, rolling up on nixie-tube digits.

Each line ticks with a rising tally sound, and the shake grows with the total. A new personal best sets the total "burning", the lab's version of Balatro's flame, and stamps NEW BEST.

### 3.3 The board (S3, S4)

- **Ranking:** TODAY ranks by score. Depth and time still show on each row.
  - Decided by Mathew (2026-11-16): rank by score. Depth still drives the score (§3.1).
- **Your percentile:** "you beat 72% of divers today", over a small histogram of today's scores with your bar lit.
- **Rival line:** "Kelp_Queen is 340 ahead". It names the player just above you, or the friend just above you once you have a lab.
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

## 4. Build slices

Each slice lands with tests, `verify_build`, a review view and a phone target. It's done only once its art is approved (§2).

| Slice | What | Art it waits on (see the brief) |
| --- | --- | --- |
| S1 Chain and score | sim, `result.score`, the HUD gauge, points floating off kills, stage-up and break sounds | A1 chain gauge, A2 nixie digits |
| S2 Tally | the autopsy ledger, count-up, shake, burn on a new best | A2, A3 ledger plate, A4 burn |
| S3 Board, part 1 | score on the server (migration, replay recompute), percentile and histogram, the rival line | A5 board row and frames |
| S4 Board, part 2 | the run file from a row, the stat tabs, records on MINE | A5, A6 run-file card |
| S5 Daily rule | its own design doc first | per rule |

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
