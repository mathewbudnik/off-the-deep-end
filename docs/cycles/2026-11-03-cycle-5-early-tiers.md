# Cycle 5: tiers 1–5 matter (first slice: the tier-2 wall)

**Constraint:** Mathew kept the "median items 6–10 in deep runs" bound (2026-11-03). Early tiers can get fairer, but late survival can't grow.

## Evidence (270 synergy runs, `gate2.mjs`)

| | head `56d6b8e` | A: lungers from tier 3–4 | **C: lungers at half rate on their first tier** |
|---|---|---|---|
| Synergy deaths, tiers 1–6 | 1 / 14 / 29 / 18 / 14 / 126 | 1 / 6 / 23 / 32 / 18 / 114 | **1 / 6 / 31 / 22 / 19 / 122** |
| Random / synergy / firstCard clear | 7.0 / 25.2 / 14.8% | 7.8 / 28.1 / 17.4% | **6.3 / 25.6 / 16.3%** |
| Median clear time | 202 s | 206 s | **209 s** (bound 170–210) |
| Median items, deep runs | 10 | **11 (fails)** | **10** |

- Tier 2 was the first tier where three things arrive together: the spitter, lungers (on a third of days), and the hp and density step.
- Variant A moved the wall to tier 4 and let strong runs go deeper, so it broke the items bound.
- Variant C keeps each day's lunger tier but brings lungers in at half rate on that tier. Deaths move later, after the player has seen more of the game. The bound holds.

## Borrowed (provisional)

- **Enter the Gungeon and Hades:** a new enemy type first appears in small numbers on the floor where it debuts, then in full packs after that.
- **Vampire Survivors:** a new wave type arrives as a trickle before it becomes a swarm.

## Change

- `src/waves.js`: `LUNGER_INTRO = 0.5` applies on `lungerFrom(key)`'s tier. `LUNGER_SHARE` is now exported for the test.
- `tests/waves.test.js`: lungers come at the intro rate on their first tier and at full rate on the next.
- Benchmark kills went from 8341 to 10632, because runs live longer. `verify_build` passes.

## Phone playtest target

- On a day when lungers start at tier 2: does tier 2 read as "a new thing to learn" rather than a pile-up?
- Is tier 3 now the harder step, and does that feel fair? (Tier-3 deaths are flat at 29 → 31.)

## Next in this cycle

- The tier-3 to tier-4 band now holds most early deaths. The next slice is the mid-run elite (§4.3) or event pacing, measured the same way and within the same bound.
