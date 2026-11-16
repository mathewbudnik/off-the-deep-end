# Boss retune: a calm first layer, tight later layers, even weekdays

**Status:** provisional, built 2026-11-15. Mathew decides by playtesting.
**Ask (Mathew, 2026-11-15):**
- The first layer of a boss should be relatively chill.
- On layers 2 and 3, the window to dodge should shrink dramatically.
- The bosses are unevenly hard.
- Boss shots are small, easy to dodge, and often miss the diver.

**Builds on:** `docs/2026-11-15-game-audit.md` §2.1, which found the weekday spread and taught the bot every boss's tells.

## 1. The layer pace (all seven bosses)

`src/boss_moves.js` `LAYER_PACE`, applied through each boss's tune function (`paced`) and idle gap (`pacedGap`).

| | layer 1 | layer 2 | layer 3 |
| --- | --- | --- | --- |
| every warning before a hit (`tell`) | ×1 | ×0.75 | ×0.55 |
| the pause between moves (`gap`) | ×1 | ×0.65 | ×0.4 |

- A warning that starts at 0.4 s or more never drops under 0.4 s (`TELL_FLOOR`). A tracking window shorter than that scales freely, so it keeps its share of its warning.
- **Borrowed from:** Hades' bosses and Hollow Knight's Radiance, which shorten their tells and pauses each phase.
- **One older rule changes:** the movesets design (§12.2) said every tell lasts at least 0.6 s. Layers 2 and 3 now go down to 0.4 s.
- The Hive Mother's tentacles run their whole life faster on later layers, so their drawing needs no change.
- **What it does to the bot:** hearts lost per minute, across all seven bosses, before and after.

  | | layer 1 | layer 2 | layer 3 |
  | --- | --- | --- | --- |
  | before | 0.6 | 1.0 | 3.9 |
  | after | 0.3 | 2.2 | 4.6 |

## 2. Boss shots and marked spots

`BOSS_SHOT` in `src/boss_moves.js`.

| | layer 1 | layer 2 | layer 3 |
| --- | --- | --- | --- |
| shot speed | ×1 | ×1.15 | ×1.3 |
| shot aims ahead of a swimming diver (share of its flight) | 0.5 | 0.8 | 1 |
| a marked spot (plate, geyser, spike, sac, magma) lands ahead of the diver (share of its warning) | 0 | 0.5 | 0.8 |

- Boss shots (the Prism Core's shards, the Vector's acid) hit from 7 units beyond the diver, up from 3, and are drawn to match.
- A diver who stands still is aimed at exactly as before; only swimming is led.

## 3. Per boss

| Boss | Change | Why |
| --- | --- | --- |
| Sentinel | the pound's gap is 120° (was 60°) | with the shorter layer-3 windup, the ring left no way out |
| Rime Stalker | scythe lunges 80 (was 38) and reaches 36 (26); blink lands 30 past the diver (50) and cleaves 64 (35); 3 spikes of 22 (2 of 18); each later layer adds a spike and a chained blink | a diver kiting at ~190 was out of every reach: it landed 11 hits in 9 fights |
| Dread Maw | lure pulls 125 (55) +30 a layer and snaps 70 (45); prowl runs 190 (120); bites step 34 (18), never through the diver; one more prowl rush per layer | the same: the lure never landed once |

The day's mutations that set these numbers were raised to stay harder than the new base: Deep Frost, Long Scythe, Deep Lure, Long Prowl.

## 4. Result

Bot kill rate of the boss for runs that reach it: 28 days, synergy and firstCard, seeds 1–3. The reading bot reads every boss's tells and reacts after 0.25 s (`src/harness.js` `REACT`).

| Boss | Day | Before | After |
| --- | --- | --- | --- |
| Rime Stalker | Sun | 100% | 75% |
| Dread Maw | Thu | 57% | 74% |
| Pyroclast | Fri | 59% | 68% |
| Vector | Sat | 53% | 67% |
| Hive Mother | Tue | 38% | 55% |
| Prism Core | Wed | 84% | 52% |
| Sentinel | Mon | 83% | 50% |

The "before" column is the reading bot without a reaction time. The spread went from 38–100% to 50–75%.

## 5. Balance gates

- `tests/balance.test.js` still runs the blind bot, and every bound passes unchanged: synergy clears 26%, random 9%, median items 9, median clear 182 s.
- The reading bot clears more (synergy 55%, random 23%, median items 11). It is a better player than the bounds were set for.
- Moving the gates to it would mean re-setting the bounds. That is Mathew's call, so it was not done.

## 6. For the phone playtest

- Does layer 1 feel calm, and does layer 3 feel like a real step up without feeling unfair?
- Can a thumb leave Rime Stalker's chained blinks on layer 3?
- Is the Dread Maw's lure (it now out-pulls a swimming diver on layer 3) answerable with a dash?
- Do boss shots read as the size they hit?
