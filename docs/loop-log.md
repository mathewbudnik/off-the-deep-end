# Overnight loop log

One line per iteration (docs/LOOP-NIGHT.md step 7): date · backlog item · change · rubric/metric before → after · kept or reverted · commit.

| Date | Item | Change | Before → after | Result | Commit |
|---|---|---|---|---|---|
| 2026-11-04 | Hierarchy: damage numbers louder than the diver (HOOK-SPEC §3) | crit 15→12, reaction 19→14 (`src/render/numbers.js`) | hierarchy 2 → 3 (d3-swarm capture) | kept | (this commit) |
| 2026-11-04 | crash fix + sync | Swarmer bite windup crashed drawEnemy (read def.lunge.windup); merged Gemini's c2317b8; runner slash reach/lunge + BITE_REST 0.15 restore synergy 32.2% -> 28.1% | random 10.7, synergy 28.1, clear 198 s, items 10 | kept | 4aa5a66, see git log |
| 2026-11-05 | C-04 breach spawns + balance sample | Balance test 3 -> 6 seeds (main passed seeds 1-3 at 28% / 10 items but measured 32% / 11 on 900 other runs); depth 5 pods 2 -> 1 | 540-run test / holdout: synergy 33.5 / 31.1 -> 26.3 / 26.3, items 11 -> 10, random 12.2 / 13.5 -> 12.6 / 10.4, clear 208.5 / 198.8 -> 209.7 / 206.6 s; endless median tier 16 unchanged | kept | see git log |
