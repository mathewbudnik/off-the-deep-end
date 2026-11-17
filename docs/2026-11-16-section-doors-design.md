# Section doors (ROADMAP 3.1)

**Status:** provisional (2026-11-16), to be judged by Mathew's phone playtest.

## The problem

The only choice in a run is the 3-card reel. Roguelike players expect a risk-or-reward call between fights. Hades offers it with its chamber doors, which show the reward before you go in. Slay the Spire offers it with its map, where you trade elites and rests on the way to the boss.

## The rule

After reels 1–4, you choose which door leads to the next floor (floors 2–5). There are two doors each time, and each shows its hazard and its reward in real numbers. The boss floor has no doors, so every player meets the boss on the same terms.

| Door | Hazard (that floor) | Reward |
| --- | --- | --- |
| FLOODED | foes move 20% faster | +1 pod: a banked pick that opens at the floor's end, like a pod you swam to |
| VENTS | a grate bursts every 3.5 s instead of 7, and its pack comes on top of the stream | the next reel is one rarity up (common → rare → prismatic) |
| QUIET | none | none |

- **Seeding:** each pair comes from `rngFor(key, "doors" + floor)`: two different kinds in a seeded order. The pair is the same for everyone that day, so the daily stays fair and the route becomes something to compare.
- **VENTS** is never offered before a reel that is already prismatic or mythic, since it would have no reward. A floor where that would happen gets FLOODED and QUIET.
- The door you take is named on the floor card (under DEPTH n) and saved in the result as `doors`, the kinds in order.

## Why these three

- **FLOODED** and **VENTS** are the two the roadmap names, and the biomes of Phase 4.1 will hang their looks on them later.
- **QUIET** is the safe door, so every pair holds a real choice. The pair is either risk against safety, or one risk against another.
- Every hazard reuses a knob the sim already has: enemy `speedMult`, the grate clock, the banked picks (V6) and the reel rarity. That keeps the slice small and the replay simple.

## Sim and log

- **Game state:** `game.takeReel(id)` on reels 1–4 now moves to a new game state, `"door"`, with `game.doors = [kindA, kindB]`. `game.takeDoor(i)` (0 or 1, where anything else counts as 0) then starts the next floor with that door. Reel 5 goes straight to the boss floor as before.
- **Logging:** `takeDoor` is a logged action (`runlog.js` ACTIONS and `ranked.js` WRAPPED), so a replay and the board's verifier see the choice.
- **Sim version:** the sim changes, so `SIM_VERSION` is restamped.
- **The world:** `world.door` holds the kind for the floor, and `startTier` clears it. VENTS raises the stored rarity, `game.day.reelTiers[n - 1]`, for that one game. The briefing reads the day before any door, so it still shows the day's rarities.

## Bots and balance

- The harness and the report tools take `strat.door(doors, game)` when a strategy has one. Otherwise they take door 0, which is a seeded random door, so the balance gates measure a mixed route.
- The balance bounds are not loosened. If a door breaks one, its numbers get tuned.

## Tests

`tests/doors.test.js` checks:
- the pairs are seeded and distinct;
- VENTS never comes before a prismatic or mythic reel;
- doors appear on floors 2–5 and never before the boss floor;
- FLOODED speeds the floor's foes and banks one pick;
- VENTS doubles the grate rate and raises the next reel's rarity;
- QUIET changes nothing;
- `takeDoor` is logged and a replay matches;
- the result carries `doors`.

## Playtest target

Can a playtester say why they picked a door? Does VENTS ever feel worth it?
