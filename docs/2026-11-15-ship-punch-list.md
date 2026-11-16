# Ship punch list: tune and cut, don't add

**Status:** provisional. Written 2026-11-15 by Claude at Mathew's request ("how do I get this to a concluded, shippable state without making it more complicated"). Mathew decides by playtesting.

**Reads together with:** `docs/2026-11-15-game-audit.md`, `docs/2026-11-15-boss-retune-design.md`, `docs/playtests/2026-11-15-playtest-report.md`, `docs/ROADMAP.md`.

## 0. Operational note

A full day's work is sitting **uncommitted** in `~/daily-lab` right now: the audit's fixes, boss retune, featured items, death lessons, colour-blind symbols, Bestiary, the events tab. `node --test` is green at 1559/1559 with it in place. Commit it (small commits per slice, as the workflow asks) before anything else touches these files — right now one bad `git clean` or a crash loses a verified day.

## 1. The real blocker isn't missing features. It's variance.

The game is already a complete loop — intake through autopsy, a career, a leaderboard, a bestiary, 54 items, 7 bosses. The feeling of "not quite addicting yet" that playtesting keeps circling back to has a name in every roguelike post-mortem: **the floor under a bad draw is too low, and the ceiling on a good draw is too high, so a run's outcome is decided before you've made many decisions.** That reads as "quirky" even when nothing is broken. Three places it shows up in today's numbers:

- **13 of 54 items clear 0% of the time as a forced solo first pick**, and 3 of those are **mythic** tier: Shadow Legion, Bloodrush, Black Hole Burps (compare Immortal Meat Pact 95%, Echo of Violence 50% — also mythics). Pulling a mythic should always feel like the best thing that can happen to a run (Slay the Spire's and Hades' rarest tiers never read as traps). Right now which mythic you pull matters more than the fact that you pulled one.
- **3 of 22 reactions almost never fire** (ECLIPSE 0/10, PINBALL APOCALYPSE 2/10, PERFECT STORM 2/10). A reaction that can't trigger is dead content: it can't be discovered, so the Archive page for it is a "?" forever. That's invisible to a player, but it's three slots of design and art doing nothing.
- **4 of 10 floor events are a coin that always lands the same way**: keepAway 8% won, frenzy 96%, elite 96%, vent 100%. ROADMAP principle 3 is "depth comes from decisions, not stats" — a reward won 96% of the time isn't a decision.

None of this needs a new system. It needs the existing numbers moved, which is the cheapest kind of fix there is and the one most likely to make the run feel tighter on every single dive, not just the unlucky ones.

**Caveat already on record (`boss-retune-design.md` §5, the item-pass notes):** the bot dashes badly and can't plan routes, so bot clear rate alone is not proof a card is bad — several of the 0%-clear items are dash-payoff cards (Fizzy Legs, Bubble Bladder, Slip Wake, Quake Boots, Phase Stomp). That's exactly why this should be a short, named list Mathew hand-tests, not a number the bot gets to tune blind.

## 2. A ship bar, so nobody has to hold the whole game in their head

Replace "did I check everything" with "did the report have any rows outside these bands." `tools/playtest_report.mjs` already prints every number below; running it and scanning for violations is a five-minute check, not a re-playthrough.

| Thing | Bar | Today |
| --- | --- | --- |
| Item or pair, forced first pick, clear rate | not 0%, not ≥ 90% (Pact and Desperado are Mathew's named exceptions) | 13 items at 0%, 2 items/pairs ≥ 90% besides the named exceptions |
| Reaction, forced, fire rate over 10 runs | ≥ 5/10 | ECLIPSE 0/10, PINBALL APOCALYPSE 2/10, PERFECT STORM 2/10 |
| Floor event, win rate | 25–90% | keepAway 8%, frenzy 96%, elite 96%, vent 100% |
| Boss, reading bot with reaction time, kill rate | 45–80% | 50–75% (already inside the bar) |
| Endless boss, god-mode build | dies under 90 s | 11 stalls past 90 s at tiers 11, 16, 21 (recurring — `src/waves.js`'s ledger has caught this twice before) |

Reading the table top to bottom: **bosses are closer to done than items and events.** The retune pass already closed the weekday spread to a reasonable band. The open work is narrower than the audit's eight-item list makes it look.

## 3. Do next, in order (each one bounded — a numbers or trigger-condition change, not a new mechanic)

1. **The 3 dead reactions.** Fix ECLIPSE, PINBALL APOCALYPSE and PERFECT STORM's trigger conditions so they fire near the rate their siblings do. Smallest fix, restores content that already exists.
2. **The 4 lopsided events.** Retune keepAway (too punishing), frenzy / elite / vent (too easy) toward the 25–90% band.
3. **Endless boss stalls at tier 16 and 21.** This is a recurring bug, not a new one (the audit says so). Worth a permanent regression test in `tests/balance.test.js` this time, so it's the last audit that has to rediscover it.
4. **Hand-test the named 13 items**, especially the 3 mythics, on a phone — not a general playtest, this specific short list. Buff the ones that are genuinely weak in a human's hands; leave the dash cards alone if they're fine with real dashing and the bot was just bad at it.
5. **The HUD event goal** (12 px, top-left, per the audit) and the small-things list (intake overlap, the blank debrief key, the "depth 1" vs "Lab depth 2/6" contradiction, Jersey 10 not self-hosted, 4/7 bosses with no music track, the share card's domain) — batch into one cleanup commit. Individually tiny; as a list, this is the "quirks" Mathew keeps noticing.
6. **The colour-blind symbols and the ten Phase 0b polish slices** already built today just need the phone check the audit couldn't do headless.

## 4. Don't start yet

Phase 3 (section doors, contaminated doses, a currency to spend) and Phase 4 (biomes, enemies 7→12, items 33→54→more) are real, cited, good ideas — but each one multiplies the balance surface at the exact moment the current surface isn't calm yet. A second in-run decision layered on top of an item pool that still has 13 traps in it makes the tracking problem worse, not better. Ship on top of a tuned Phase 0–1, then add breadth as content updates (how Slay the Spire's and Balatro's post-launch patches work) rather than before launch.

One small thing this pass noticed: `docs/ROADMAP.md` §3 still says "Items (33 offered)" from 2026-11-09; the pool is 54 now. Harmless, but it's the same kind of drift this whole doc is about — update it when an agent next touches that table.

## 5. What "more life, not more complexity" actually means here

The juice work already shipped (living home, living autopsy, count-ups, the shutter, UI sound, death lessons) is the right lever, and it's a feel axis, not a systems axis — exactly the kind of "life" that doesn't cost tracking budget. The same is true of what's left: finishing music for the 4 silent bosses, the HUD readability fix, and the colour-blind check are all juice, not scope. The item and event tuning above is the other half: a roguelike's "addicting" feeling comes disproportionately from *every* run feeling live, not from how many systems it has.
