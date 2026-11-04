# Overnight loop log

One line per iteration (docs/LOOP-NIGHT.md step 7): date · backlog item · change · rubric/metric before → after · kept or reverted · commit.

| Date | Item | Change | Before → after | Result | Commit |
|---|---|---|---|---|---|
| 2026-11-04 | Hierarchy: damage numbers louder than the diver (HOOK-SPEC §3) | crit 15→12, reaction 19→14 (`src/render/numbers.js`) | hierarchy 2 → 3 (d3-swarm capture) | kept | (this commit) |
| 2026-11-04 | crash fix + sync | Swarmer bite windup crashed drawEnemy (read def.lunge.windup); merged Gemini's c2317b8; runner slash reach/lunge + BITE_REST 0.15 restore synergy 32.2% -> 28.1% | random 10.7, synergy 28.1, clear 198 s, items 10 | kept | 4aa5a66, see git log |
