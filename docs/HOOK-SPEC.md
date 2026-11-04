# Hook spec: what "poppy" and "hooking" mean for Daily Lab

Status: provisional (2026-11-04). The overnight loop (`docs/LOOP-NIGHT.md`) scores the game against this every cycle. Mathew decides fun by playtesting, so where this spec and his phone disagree, the phone wins and this file changes.

Two halves. **Metrics** are counted headless by `tools/hook_report.mjs`. The **rubric** is scored by eye from `tools/capture.html` captures. Neither measures difficulty, which stays the balance gate's job (`tools/verify_build.mjs`).

## 1. Hook metrics (headless, invincible diver)
| Metric | What it counts | Target | Borrowed from |
|---|---|---|---|
| Reward cadence | Seconds between reward moments: a level-up, a pick, a pod, a 3+ multi-kill in 0.5 s, a crit burst, a layer word, an item's first visible proc | Median ≤ 4 s, longest gap ≤ 12 s | Vampire Survivors and Brotato: something good happens every few seconds |
| Dead air | Longest stretch with no kill and no event | ≤ 6 s | Downwell and Nuclear Throne never let the screen go quiet |
| Escalation | Kill rate on depth 5 ÷ depth 1 | ≥ 1.5 | Vampire Survivors' power curve: you feel yourself get stronger |
| Novelty | Gaps between first-time sightings (enemy, item effect, word, reaction) in the first 180 s | Longest gap ≤ 30 s | Hades and Into the Breach introduce one new thing at a time |
| Feedback coverage | Each `world.events.*` kind has a drawn response *and* a sound | 100% | "Juice it or lose it" (Jonasson and Purho, 2012) |
| Clutter peak | The most enemies, shots and numbers on screen at once | Readable in a phone capture | Readability first, as in Celeste and Hollow Knight |

## 2. Look-and-feel rubric (scored 1–5 per capture)
Score each capture in `captures/<run>/` on these, then write one line on what's missing.

1. **Pop:** within half a second, can you tell the diver, the enemies and the pickups apart? Silhouette and value contrast against the floor.
2. **Hierarchy:** the most important thing on screen is the brightest and largest. In a fight that's the diver and the nearest threat, not the floor tiles.
3. **Alive:** across the 6-frame strip, something meaningful moves in every frame. Bubbles and caustics don't count as action.
4. **Juice:** a hit flashes and squashes the target, a kill pops with particles and a number, and a pickup sparkles and sounds. Vlambeer's "The art of screenshake" and "Juice it or lose it".
5. **Colour roles:** hero mint, enemies muted violet and grey, rewards warm or gold, danger red. Every colour means one thing (`docs/art-spec.md`, `src/render/palette.js`).
6. **Type:** the HUD is legible at phone size, uses at most three sizes per screen, and every number is readable at a glance.
7. **Payoff:** reward screens build anticipation, then reveal, then celebrate (Balatro's chip count, Peggle's Ode to Joy).
8. **Density:** the fight fills the frame. If more than half a phone capture is empty floor mid-floor, the score is 2 or lower.

**Scale:** 5 = would pass in a Steam trailer; 3 = clear but flat; 1 = hard to read or dead.

## 3. Baseline findings (first capture run, 2026-11-04, `captures/baseline/`)
- **Density:** the depth-3 "swarm" scene shows the diver and two or three foes on a mostly empty floor (density about 2). The same was true on depth 1.
- **Hierarchy:** big red damage numbers ("24") are the loudest thing in the frame, louder than the diver.
- **Boss floor:** the boss sits at the bottom edge while the diver is centred under a spotlight, and the frame between them is empty.
- **Small elements:** the HUD layer tiles read, but they're small. The layer-colour ring on specimens is thin at phone size.

## Rules the loop keeps
- **Allowed:** feel and pacing (visuals, juice, UI, sound, text, and pacing numbers within the balance gate). New systems or rule changes go to Mathew.
- **Determinism:** randomness comes only from `rngFor` in the sim, and captures are deterministic.
- **House rules:** no emoji in the game, no hints on cards, never loosen a balance bound.
- **Art:** Gemini owns `assets/`. The loop draws code shapes and writes briefs to `docs/ART-HOOKS.md`.
