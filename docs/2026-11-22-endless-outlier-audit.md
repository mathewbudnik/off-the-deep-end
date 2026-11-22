# Endless outlier audit (2026-11-22)

Mathew: playtesters had several runs "easily over depth 50". The game should feel "a little broken", and it was close to breaking.

## Source

The board's public reads (`/days/:day/board?by=deep`, `/runs/:id/replay`) were enough. Nothing was written and no admin token was used.
Each run's replay was re-simulated on the commit that matches its sim version (`ced766f7b8d3` = 446a15b). All four replayed to the board's depth exactly.

| Run | Depth | Time | Items (levels) | Hearts lost | Meat Pact saves | Key items at L3 | Why it scaled |
|---|---|---|---|---|---|---|---|
| Gemmma 11-21 | 66 | 28:46 | 36 (86) | 185 | 13 | Meltdown Core, Echo of Violence, Black Hole Burps, Bullet Hose, Midas, Fountain Fangs, Last Gasp, Meat Pact | Took 0 hits from depth 1 to 29. Fountain Fangs kill-heals and the 20 s Meat Pact recharge carried depths 36-66. |
| gibba 11-20 | 61 | 28:41 | 38 (87) | 240 | 7 | Meltdown Core, Echo, Black Hole, Bullet Hose, Daisy Zapper, Fountain Fangs, Beefcake Gland, Meat Pact | Kills stopped at about depth 44 (foes unkillable). It then kited for 17 depths at 1-5 hearts, healed by the drone, frenzy and Fountain Fangs. |
| Athew 11-22 | 61 | 26:27 | 39 (83) | 176 | 7 | Meltdown Core, Echo, Black Hole, Colossus, Beefcake Gland, Bloodrush, Midas, Daisy Zapper | The Beefcake bubble, dodges and braces stopped half of all hits. Kill-heals refilled the rest. |
| Jat 11-22 | 56 | 25:04 | 35 (77) | 178 | 9 | Meltdown Core, Echo, Black Hole, Colossus, Fountain Fangs, Bloodrush, Callus Patch, Thick Hide | The same pattern, with Healer Drone hearts. |

Patterns across all four runs:
- **Endless hands out builds.** There was a pod every 25 s, plus events and boss rewards: about 1.4 picks per depth. By depth 30 each run held every key item at L3, and it finished with 35-39 items.
- **The scaling never reached the hearts.** Endless health and damage doubled every 45 s, but a touch still cost 1 heart. Hits landed only 1-2 times per depth, and a heart every 3 s from Fountain Fangs L3 out-healed them.
- On the live build the run was ended by the hunt's leak (from 25:00), and the Meat Pact recharged on a timer. Main had already replaced both (deep hits from 12:00; Pact is one charge per level). Main alone still let these builds reach depth 45-56 in the sim.

## Method (scratch tools, not committed)

- **Ghost runs.** The harness bot plays each run's day while the human's real build is forced in at every depth (snapshots taken from the replay). On the live code the bot reaches 56-67, so the ghost matches the humans' 56-66.
- **Leave-one-out.** The same ghost runs with one item removed from every snapshot. Mean endless depth on main: 51.7 with every item. Removing Meltdown Core gave 39.0, Beefcake Gland 40.8, Meat Pact 41.4 (n 5, already fixed on main), Fountain Fangs 42.5, Echo of Violence 43.3. Each other item cost under 6 depths.
- **Natural runs.** The synergy bot ran 90 days x 3 seeds, so typical players aren't measured by the outliers.

## Changes (my call, by the engagement test)

1. **Deep hits from 8:00 of endless, +1 heart every 4:00 (was 12:00 / 6:00).** This follows Risk of Rain 2's difficulty clock and the Binding of Isaac's full-heart hits on later floors. Most of the bot's normal endless runs end before 8:00, so the change only reaches the outliers.
2. **From depth 16, the endless pod lands on even depths only.** Vampire Survivors and Brotato slow level-ups as a run goes on so builds stay builds. Events and boss rewards are unchanged, so a pick still comes about every 25-40 s.
3. **Meltdown Core +60/75/90% (was 60/120/156%).** Statuses trigger nonstop, so its uptime is about 100%. L1 is unchanged.
4. **Beefcake Gland regrows in 7/5.5/4.5 s (was 7/5/3.5).** A common item was worth 11 depths at L3. L1 is unchanged.
5. **Fountain Fangs L3 heals at most once every 4 s (was 3).** L1 and L2 are unchanged.

Mythics were left alone (they are meant to be the broken part), and so was the 6-floor daily.

## Before / after (sim)

| Build (ghost, 6 seeds, median of runs reaching endless) | Live code (446a15b) | Main before | After |
|---|---|---|---|
| gibba 11-20 (human 61) | 64 | 45 | 31 |
| Gemmma 11-21 (human 66) | 60 | 50 | 35 |
| Athew 11-22 (human 61) | 56 | 56 | 33 |
| Jat 11-22 (human 56) | 56 | 51 | 32 |

"After" models the pod change as 65% of the human's endless picks from depth 15. The ghost can't re-draft, so it uses the human's own pick order, slowed down.

| Synergy bot, 90 days x 3 seeds | Clear rate | Endless depth of clears p25 / p50 / p75 / p90 / max |
|---|---|---|
| Main before | 22.2% | 11 / 25 / 32 / 35 / 45 |
| After | 22.6% | 11 / 23 / 25 / 28 / 35 |

The clear rate and the typical run are unchanged. The tail is shorter.
