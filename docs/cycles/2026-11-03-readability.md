# Readability slice (playtester feedback, 2026-11-03)

Plan: `~/.claude/plans/tidy-purring-whisper.md`, phase 1. This slice comes before the element-family rework so the next playtest can judge builds.

## What testers said
- "Zoom out the camera. It's way too hard to see what's happening."
- "Add a skull to the poison bar and a hook to the rupture bar."
- "There's one that's an arrow pointing upward, idk what that does." This is the mini-mission reward icon.
- "Flash the boss's name on screen."

## Change
- **Zoom.**
  - `VIEW` went from 180×320 to 225×400, and `VIEW_MAX.h` from 400 to 500, in `src/world.js`.
  - A 390×844 phone now shows 225×487 units instead of 180×390.
  - The spawn margin follows `VIEW`, so spawns stay off-screen on all three test phones (`tests/spawn-offscreen.test.js`).
- **Status bar icons.** `METER_ICONS` in `src/render/draw.js`: a 5×5 pixel skull on the toxin bar and a hook on the rupture bar, in each bar's own colour.
- **Mini-mission rewards.**
  - `REWARD_LABEL` (ITEM, HEART, LEVEL) plus `rewardGlyph`, which draws a ribboned box, a heart or an up-chevron in code.
  - This replaces the gift emoji, the cross and the arrow on the tracker, the event card and the DONE stamp.
- **Boss card.**
  - `bossCard`: the strain name plus its layer order, for 1.8 s from the first frame each boss is drawn.
  - It runs on the wall clock, so the sim doesn't wait for it, and endless bosses get one too.
  - Cited: the Hades and Hollow Knight title cards.

## Balance (270 runs each, 6–10 items bound kept)
| | before (`e2fcc51`) | zoomed |
|---|---|---|
| Random / synergy / firstCard clear | 6.3 / 25.6 / 16.3% | 5.9 / 27.8 / 17.4% |
| Median clear time | 209 s | 207 s |
| Median items, deep runs | 10 | 10 |
| Synergy deaths, tiers 1–6 | 1 / 6 / 31 / 22 / 19 / 122 | 1 / 7 / 17 / 19 / 17 / 134 |

Enemies now spawn farther out, which takes some pressure off tiers 3–5. Deaths shift toward the boss.

## Also in this step
- Merged `main` (Gemini's `159ce0b`: animated black hole, explosions, skid-mark trail and an icon flavor pass).
- Main's other commits were copies of work already on this branch.

## Phone playtest target
- Can you follow the fight at the new zoom, and does the diver still feel big enough?
- Can you tell toxin from rupture at a glance?
- Does each mini-mission reward say what it gives?
- Does the boss card land as the boss arrives, without blocking a dodge?
