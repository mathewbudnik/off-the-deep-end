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

## Pass 2: fast daily runs (same day)

Mathew's direction after more playtesting: fast daily runs, depth 30+ extremely hard, never a 30-minute build. He also flagged i-frame and dash stacking, rupture numbers in the millions, spread items that do a lot but don't read, and bosses melting.

Targets used:
- The top board builds (ghost runs): median depth under 30 and run time around 11-12 minutes.
- The synergy bot: clear rate inside the balance test's band (7-45%), median clear time 170-220 s, and the typical run's depth about where it was.
- A rupture burst at most 15x a dart. The day's boss lasts at least about 30 s and an endless boss at least about 15 s, even for the top builds.

What the data showed:
- **i-frames.** In the real replays, three of the four top runs sat on the 0.6 s dash floor and were invulnerable 59-66% of the time past depth 35 (Athew: 65 dashes a minute). The bot doesn't dash-spam, so the ghost runs don't show this; the fix is set by the arithmetic.
- **Rupture.** It was a share of max hp, so it grew with the foe, not the build. In the top builds' runs it did 45% of all damage, with single bursts of 1,050x (median) to 11,500x (p90) a dart.
- **Bosses.** The top builds broke the day's boss in 27 s and endless bosses in 8-9 s. The bot's normal runs took 46 s and 15 s.

Changes:
1. **Dash cooldown floor 0.88 s (was 0.6).** That is exactly Fizzy Legs L3 alone, so stacking more dash cards buys held dashes, never faster ones. Dash i-frames cover at most a third of the time (57% with dash-through items). Enter the Gungeon and Hades keep the dodge on a fixed clock for the same reason.
2. **A rupture burst deals at most 15x the diver's damage, after every multiplier.** On floors 1-6 this barely bites (the bot's p90 burst there is 14x). In endless it scales with your build instead of the foe's health. Rupture-spreading items (Popped Rivets, Plague Pustule, Bloodrush, Meltdown Core) lose their late-game reach through this cap.
3. **Boss damage soak.** A layer takes full damage up to 10% of its max hp a second, and 25% of anything past that budget. A fresh layer starts with a full budget. This follows Hush's damage-per-second cap in the Binding of Isaac.
4. **Deep hits +1 heart every 3:00 after 8:00 (was 4:00).** Bots rarely live that long; it is aimed at players who dodge better than the bot.
5. **Meltdown Core reads.** An exposed foe pulses amber, and the meltdown burst sprite now plays when Meltdown exposes a foe. It used to play on every toxin trigger, with or without the item. Rivets and Pustule already draw their spread lines.

Before / after (sim, the commit before this pass vs this pass):

| | Before | After |
|---|---|---|
| Top builds (ghost, 24 runs): depth p50 / p90 / max | 33 / 36 / 39 | 29 / 30 / 30 |
| Top builds: run minutes p50 / p90 | 12.4 / 14.3 | 11.4 / 11.9 |
| Top builds: day's boss s (median) / endless boss s | 26.7 / 9 | 32.1 / 16 |
| Top builds: biggest rupture burst / dart (p50 / p90) | 177x / 2,956x | 15x / 15x |
| Synergy bot (270 runs): clear rate | 22.6% | 18.5% |
| Synergy bot: clear time median | 172 s | 174 s |
| Synergy bot: endless depth of clears p50 / max | 21 / 35 | 22 / 33 |
| Synergy bot: run minutes of clears p50 | 9.2 | 9.6 |
| Synergy bot: day's boss s / endless boss s (median) | 47 / 15 | 49 / 22 |

## Pass 3: the item cut (same day)

Mathew approved "a brutal cut and clean everything" once the retune landed. The pick data comes from the 9 board replays: how often each card was offered and how often it was taken. A card was cut when it was rarely taken and a kept card already does its job. Cut cards are retired (never offered, still readable for old runs and the archive), the usual way since the R1 merge.

| Card | Taken / offered | Now | Why, and the precedent |
|---|---|---|---|
| Fizzy Legs (common) | 3 / 23 | Merged into Bubble Bladder | Two dash cards that stacked into the i-frame problem. Bubble Bladder now holds 2/3/3 dashes and cuts the cooldown 15/30/45%, so L3 sits on the 0.88 s floor alone. Hades and Gungeon keep one dodge upgrade line. |
| Barnacle Orbit (rare) | 0 / 28 | Cut | Never taken. Scald Aura is the hurt-what's-near-you card. Vampire Survivors keeps one orbit weapon per role. |
| Drone Dock (rare) | 1 / 26 | Cut | Gunbot Brood, Healer Drone and Possession Spores already give allies. Brotato's lesson: one ally per job, or none read. |
| Quake Boots (rare) | 1 / 22 | Cut | Body Slam is the dash-damage card. Flash Freeze and Phantom Quake moved to it. |
| Barnacle Boots (rare) | 1 / 14 | Cut | Bloodrush already cuts and ruptures on a dash. |
| Slip Wake (rare) | 2 / 30 | Cut | Skid Marks is the trail card. |
| Plant and Charge (rare) | 2 / 20 | Cut | Deadeye Stance and Sentry Spawn are the stand-still cards. |
| Retaliation Gland (rare) | 2 / 10 | Cut | Rage Juice is the when-you-lose-a-heart card. |
| Rewind Rift (prismatic) | 6 / 42 | Cut | The most complex dash card and rarely taken. Last Stand moved to Skid Marks. Its either-or rule with Bloodrush is gone with it. |

The most-taken cards for comparison: Immortal Meat Pact 13 / 13, Callus Patch 12 / 15, Midas 12 / 15.

After the cut there are 42 cards in the offers: 14 common, 16 rare, 5 prismatic, 7 mythic (was 51). Seven dash-triggered cards became four. Every reaction still has two live cards (reactions.js: Soda Geyser, Flash Freeze, Sonic Boom, Phantom Quake, Eclipse and Last Stand were rehomed). Art and copy for the cut cards stay in place, since retired cards are still drawn for old runs.

Difficulty after the cut (synergy bot, 90 days x 3 seeds, same as pass 2): clear rate 18.5% to 18.9%, median clear time about 174 s to 183 s (still inside the 170-220 s target), the day's boss 49 s to about 56 s, endless depth of clears max 33 to 30. The cut cards were rarely the bot's picks too, so the curve barely moved.
