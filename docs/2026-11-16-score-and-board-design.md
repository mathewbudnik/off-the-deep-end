# Score, chain and a board worth opening

**Status:** proposed (2026-11-16) for Mathew. Nothing here is built.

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

**Chain.**
- Each kill adds 1 to the chain and refreshes a 2.5 s timer.
- The chain sets the multiplier in stages: x1 → x1.5 → x2 → x3 → x4 → x6 → x8, one stage every 12 kills.
- If the timer runs out, you drop one stage. If you're hit, you lose half your stages, rounded down; it's never a full reset (Hi-Fi Rush).
- Movement, the game's one skill, now pays every second. Staying close enough to keep killing and untouched enough to keep the stage is the decision.

**Score.**
- Each kill scores its base times the multiplier:

  | Foe | Base |
  | --- | --- |
  | swarmer | 10 |
  | runner | 15 |
  | lunger | 25 |
  | special | 30 |

- Bonuses on top:

  | Event | Score |
  | --- | --- |
  | floor event won | 300 |
  | depth reached | 200 each |
  | boss layer broken | 500 |
  | clear | 2000 |
  | clear time | 10 per second under 240 s |

- These numbers are starting points. Bots tune them so the board spreads and the median scores sit well apart.
- **Fair:** worked out in `world.js` from frames, so the same day and the same inputs give the same score. The server's replay recomputes it, so a score can't be forged.
- **Saved:** `result.score` and `result.bestChain`.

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
  - This changes what wins the day, so it's Mathew's call.
  - The other option is to keep depth first and break ties by score.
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
