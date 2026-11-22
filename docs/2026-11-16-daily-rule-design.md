# The daily rule (score-and-board slice S5)

Status: **draft, provisional** (2026-11-16). This is the design for slice S5 of `docs/2026-11-16-score-and-board-design.md` §3.4. Nothing here is built yet. Mathew decides fun by playtesting; every call below is borrowed from a game that solved the same problem, and it can be overturned by the first phone playtest.

## 1. The problem

The board now ranks a shared score (S3), and every diver plays the same seeded run. Today's run already differs from yesterday's in:

- its item draft and weapon (`daily.js buildDraft`);
- its featured items and the day's name, such as "Slip Wake day" (`daily.js featuredItems`, quality design S7);
- its boss and the boss's mutation (`bosses.js bossForDay`, `mutationForDay`);
- its doors (`doors.js doorsFor`).

All of those change *what you find*. None of them changes *how the whole run plays*. After a week the dives feel alike: the same pace, the same pods, the same floor rhythm. Mathew's note behind this design (2026-11-16): the game feels stale.

The daily rule is one run-wide rule per day that every diver plays under. It answers "what's different today?" in one line, before the first floor.

## 2. What other games do

| Game | Daily twist | What we take |
| --- | --- | --- |
| Slay the Spire, Daily Climb | 2–3 modifiers a day from a pool (some good, some bad, some odd), shown on the start screen, one shared seed and one board | One rule a day, named on the briefing, the same for everyone. We use one rule, not three: our run is 10 minutes, not an hour. |
| Balatro, Challenge Decks | Each challenge is one hard rule ("no shop jokers", "hands score x0.5") that reshapes the strategy | A rule should change *decisions*, not only numbers. |
| Isaac, Daily Run | Seeded run with a daily challenge-style tweak on some days | Some days can be "plain": the rule pool includes a quiet day. |
| Hades, the Pact of Punishment | Each condition is one readable lever (enemy speed, fewer rewards, a timer) | Each rule is one lever that already exists in the sim. |
| Risk of Rain 2, Prismatic Trials | A weekly seed with fixed artifacts that change the run's rules | Artifacts like "Sacrifice: no chests, items drop from kills" show how a rule can move where items come from. |
| Nuclear Throne and Spelunky 2 dailies | One attempt, no modifier: the seed is the twist | Our one attempt and our board stay as they are; the rule sits on top. |

## 3. The design

### 3.1 One rule a day

- `rules.js ruleForDay(key)` picks one rule from `RULES`, seeded with `rngFor(key, "rule")`. Determinism holds: the same day gives the same rule. No `Math.random`, no `Date`.
- **The pool avoids clashes:**
  - it never picks a rule that cancels today's featured items (a "no pods" day never features a pod-only item);
  - it never picks a rule that breaks the boss mutation (a "boss arrives early" rule never meets a mutation that needs the full arena).
  - `ruleForDay` filters the pool by a `clashes(day)` check before drawing.
- **No repeats:** the same rule never runs on two days in a row. The draw skips yesterday's rule (`ruleForDay(previousDay)`), which stays deterministic.
- **A quiet day:** one weekday in seven (the day's dive number mod 7 = 0) is QUIET: no rule. Isaac and Spire both keep plain days, and a plain day lets the other rules read as rules.

### 3.2 The rule pool (first set of 10, provisional)

Each rule is one lever the sim already has. **Bold** marks the lever's site.

| Rule | Line on the briefing | Lever | What it changes in play |
| --- | --- | --- | --- |
| VOLATILE | Foes burst when they die. | a small blast on kill (**combat.js** kill event, like Pocket Boom's) | Close kills hurt; kiting changes; chains get dangerous. |
| SWARM | Twice the foes, half their health. | `tierPlan` spawn rate x2, `hpMult` x0.5 (**waves.js**) | More kills, more chain; crowd control items shine. |
| HEAVY | Half the foes, twice their health. | the reverse of SWARM | Single-target items shine; the chain is harder to hold. |
| DRY | No pods. Every reel shows four cards. | pod spawns off (**pods.js**); reel offers 3 → 4 (**offers.js**) | Items come only from reels; the reel is the whole decision. |
| OVERCLOCK | Twice the fire rate, twice the foe health. | `stats.fireRate` x2, `hpMult` x2 | Faster, noisier fights; on-hit items stack faster. |
| THIN AIR | Dash recharges twice as fast. You have one less heart. | dash cooldown x0.5, max hp - 1 | Movement is the skill (CLAUDE.md); this day leans into it. |
| CONTAMINATED | Every reel has a dose. | `doseFor` always offers one (**doses.js**) | The risk-reward of doses (ROADMAP 3.2) every reel. |
| LONG CHAIN | The chain timer is twice as long. | `CHAIN.timer` x2 (**score.js**) | A score day: the multiplier is easier to reach. |
| FRAGILE CHAIN | A hit drops the chain to x1. | a hit resets the stage instead of halving it (**score.js**) | A clean-play day: the top of the board is whoever never gets hit. |
| NO REROLLS | No rerolls. One more item on reel 1. | `REROLLS` 2 → 0 (**game.js**); reel 1 offers 4 | Commit early; the first reel matters more. |

Not in the first set, kept for later: rules that need new art (darkness, fog), new enemies, or a new mode (a timer day). Hazard levels (ROADMAP 5.1) may reuse the same levers, but the daily rule and Hazard never stack on the daily.

### 3.3 Where it shows (no new screens)

- **Briefing:** the specimen file gets a "TODAY'S RULE" line under FEATURED TODAY: the rule's stamp (art R1) and its one-line text from the table. On a first-ever dive the rule waits, as the featured block does, until after the tutorial dive (onboarding stays plain).
- **HUD:** none. The rule is read once, before the dive. Spire shows its modifiers only at the start.
- **Board:** the TODAY title reads "TODAY · VOLATILE", so the day's board names its rule. Run files (S4) and the share card carry the stamp.
- **Autopsy:** the ledger header names the rule ("VOLATILE DAY"), so a score is read against its day.
- **No hints on cards** (CLAUDE.md): the rule never tags an item as good for today.

### 3.4 Score and the board

- The board compares one day, so everyone shares the rule and the board stays fair.
- **Personal bests** cross days, and a SWARM day scores higher than a HEAVY day. The NEW BEST burn (S2) still counts all days. Records on MINE (S4) add the best score *under each rule* once a rule has been played twice. Spire's daily keeps one personal best, and that's fine for us too. Provisional.
- **The score tables don't change per rule.** LONG CHAIN and FRAGILE CHAIN change how the chain moves, not what a kill is worth.
- **The verifier needs no change:** the rule is part of the sim, so the replay plays under it.

### 3.5 Determinism and the sim version

- `rules.js` is a sim file: it goes into the sim version, and the levers read `world.rule`.
- A rule only moves numbers through existing sites (`tierPlan`, `stats`, `CHAIN`, `REROLLS`, offer counts, `doseFor`). No new randomness. A rule that needs a draw uses `rngFor(key, "rule:<id>")`.
- The day's rule is in `buildDay(key)` as `day.rule`, beside `day.featured`. A replay rebuilds it from the key, so old logs replay unchanged. The sim version pins the rule pool, as it pins everything else.

## 4. Balance gates

Every rule must pass before it joins the pool. These are the bounds; never loosen them to fit a rule (CLAUDE.md).

- **The 10-seed benchmark under the rule:** 10/10 runs reach tier 3+ (the same bar as `verify_build`).
- **Score spread:** with `tools/score_report.mjs` per rule, the median score stays within 0.6x–1.6x of the no-rule median, so no day breaks the board's sense of scale.
- **Clear rate:** with `tools/playtest_report.mjs` per rule, the ace bot's clear rate stays within ±15 points of the no-rule rate. A rule may make the day harder, but no day may be unwinnable or free.
- **The depth beats exploits rule** (score design §3.1): a run one band deeper still wins 90%+ of score match-ups under every rule.

## 5. Slices

| Slice | What | Art |
| --- | --- | --- |
| R1 | `rules.js` (`RULES`, `ruleForDay`, clash and no-repeat filters, the quiet day), `day.rule`; the levers for the first four rules: SWARM, HEAVY, LONG CHAIN, NO REROLLS (numbers only); the per-rule balance gates in a test and `tools/rule_report.mjs`. | none |
| R2 | The briefing's TODAY'S RULE line, "TODAY · RULE" on the board, the ledger header, the share card stamp; review views `briefing-rule`, `board-rule`. | R1 stamps |
| R3 | The other six rules (VOLATILE needs a blast effect; DRY and CONTAMINATED touch offers); each passes §4 before it joins the pool. | R1 stamps |
| R4 | Per-rule bests on MINE, once a rule has been played twice. | none |

### R1 built (2026-11-19), provisional

- `src/rules.js`: `RULES`, `POOL`, `ruleForDay` (seeded by `rngFor(key, "rule")`, walked forward from dive 1 so no rule runs two days in a row; every 7th dive is quiet; the orientation tank and any key before dive 1 have no rule), `applyRule` (regular floors only; boss waves untouched). `buildDay(key, { rule })` puts `day.rule` on the day; tools can force a rule or none.
- No clash filter yet: none of the R1 rules can cancel a featured item or a boss mutation. It comes with the R3 rules that can (DRY, CONTAMINATED).
- **The pool is three rules, not four.** Balance gates (`tools/rule_report.mjs 14 3`: 14 days x 3 seeds x ace, gamer and casual bots, the same days with no rule as the baseline):

| Rule | Levers | Median score vs no rule | Ace clears vs no rule | Gates |
| --- | --- | --- | --- | --- |
| SWARM, "More foes, weaker foes." | spawns x1.3, health x0.7, cap x1.15 | 1.36x | +5 pts | pass |
| LONG CHAIN | chain timer x2 | 1.00x | 0 | pass |
| NO REROLLS, "No rerolls today." | rerolls 2 to 0 | 1.18x | 0 | pass |
| HEAVY (out) | x0.5 spawns / x2 health, then x0.75 / x1.4 | 0.11x both times | -14, then -19 | fail |

- SWARM at the design's x2 / x0.5 scored 1.83x on the first, smaller run, so it was eased. More kills is more score, so SWARM sits above a plain day by nature.
- HEAVY is out of the pool: kills feed both the score and the diver's levels, so fewer foes starves the build. It needs a different lever (tougher foes that drop more XP, say) before it returns.
- NO REROLLS: the design's "one more item on reel 1" needs a fourth dispenser slot. A rarer first reel in its place made the day easier (ace clears +29 points), so the rule is the cost alone.
- LONG CHAIN moves nothing for the bots, which rarely let the chain lapse. It should matter more to a human; the playtest decides.
- One SWARM run hit the open endless problem (ROADMAP 4.2): a sustain build at endless depth 56 could neither kill the boss nor die. The report counts such a run as a stall.
- Nothing shows the rule yet: that is R2. R1 should not go live before R2, or players meet a rule nobody told them about.

### R2 built (2026-11-19), text only, provisional

- **Briefing** (`briefing.js` `ruleModel`, `ruleBlock`): TODAY'S RULE, the name in the featured gold and its one line, under the strain. It shows on a first dive too, outside the closed specimen file: unlike the featured items, the rule changes the run whether or not you read it (a change from §3.3). A quiet day reads QUIET DAY, "No rule today."; the orientation tank and pre-daily practice show nothing.
- **Board**: the TODAY title gets the rule on a smaller second line inside the plate ("TODAY" over "LONG CHAIN"); one line wrapped out of the plate.
- **Autopsy**: `result.rule` is saved with every run; the ledger's header reads "SWARM DAY".
- **Not done:** the A8 stamps (Gemini) and the share card stamp, which waits for them. Review views: `briefing-rule`, `board-rule`, `tally-rule` (the autopsy views render dark in headless Chrome, `tally-death` included; checked by rendering the ledger directly).

Each slice lands with tests, `verify_build` and a review view. It gets a phone playtest target:

> Does the briefing's rule change how you play the first floor? After a week, can you name yesterday's rule?

## 6. Art (for the brief, as A8)

**A8, rule stamps (`ui/rules/<id>.png`):**
- one per rule, 48 × 48, 1 frame: an inked rubber stamp in the lab's style, the rule's mark in the middle;
- VOLATILE: a burst; SWARM: many small dots; HEAVY: one large shape; DRY: a crossed-out pod; OVERCLOCK: a gauge; THIN AIR: a feather; CONTAMINATED: a vial; LONG CHAIN: long links; FRAGILE CHAIN: a broken link; NO REROLLS: a crossed-out arrow loop;
- one ink colour per stamp, from the palette; no text, no numerals (the code writes the name).

**Checker:** size, binary alpha, at most 3 colours plus the outline, no `#7CF5D0`, no `#F4E04D`.

## 7. Open for Mathew

- Ten rules is a first guess. The pool could start with four (R1) and grow as playtests prove each one.
- The quiet day once a week: keep it, or a rule every day?
- Per-rule bests (R4): worth it, or noise on MINE?

### R3 built (2026-11-21), provisional

Six rules written; three pass the §4 gates and join the pool (`tools/rule_report.mjs 14 3`, the same days and seeds as R1; no-rule baseline median 2,465,519, ace clears 62%):

| Rule | Levers | Median score vs no rule | Ace clears vs no rule | Gates |
| --- | --- | --- | --- | --- |
| OVERCLOCK, "Faster fire, twice the foe health." | fire rate x1.5, floor health x2 | 1.09x | +7 pts | pass |
| THIN AIR, "Dash twice as fast. One heart less." | dash cooldown x0.5 (never under the 0.6 s floor), max hearts -1 | 0.74x | +5 | pass |
| FRAGILE CHAIN, "A hit drops the chain to x1." | `scoreHurt` resets the stage | 1.00x | 0 | pass |
| VOLATILE (out) | a grunt bursts into shards: 3 at 90/0.9 s, then 2 at 60/0.6 s | 0.03x, then 0.12x | -29, then 0 | fail |
| CONTAMINATED (out) | a dose on every reel 2-5; then reels 2-4 cost the dash, reel 5 a heart | 0.24x both times | 0, then +2 | fail |
| DRY (out) | no pods; then also every reel one rarity up | 0.09x both times | -40, then -36 | fail |

- OVERCLOCK at the design's x2 fire rate scored 1.87x and +26 clears: on-hit items scale with fire rate faster than foe health. x1.5 passes.
- VOLATILE and CONTAMINATED stopped costing clears once eased, but they shorten endless, which is where most of the score is. They need a lever that leaves endless alone (VOLATILE only on floors 1-5, say) before they return.
- DRY: pods are too much of the build to take away. It needs something in their place that is not more items (a reroll per lost pod, say).
- The three are in `rules.js` `OUT_OF_POOL`: defined and tested, never drawn. No clash filter was needed, since the rules that could clash (DRY, CONTAMINATED) are out.
- Adding rules to the pool redraws every day's rule from the new sim version on; past dives keep the rule they were saved with.
- Stamps for the new rules wait on Gemini's A8, like the R1 rules.

### R4 built (2026-11-21), provisional

- Each filed dive saves its rule (`storage.js` `recordDive`: the rule id, `null` on a quiet day). Dives filed before this have none and are left out.
- MINE's records gain a BEST BY RULE list under the record tiles: a rule's best score, once you have dived it twice (`board.js` `ruleBests`, `RULE_BEST_AFTER`), best first, with the dive count. Quiet days count as QUIET.
- Tests: `tests/ui-board.test.js` (ruleBests, the saved rule).
