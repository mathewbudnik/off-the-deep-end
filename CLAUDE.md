# Daily Lab

A daily phone roguelite: everyone dives the same seeded run each day.
- The diver auto-fires at the nearest enemy; the skill is movement.
- Between floors you pick items from a 3-card reel.
- Floor 6 is a layered boss; endless comes after it.

The game is plain ES modules with no dependencies and no build step.

## Run and verify

```bash
export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"
node tools/serve.mjs            # http://localhost:8790 (PORT=... to change)
node --test                     # unit tests, must all pass
node tools/verify_build.mjs     # tests + 10-seed benchmark, must say ALL GATES PASSED
```

On localhost, `?dev` opens the dev kit and `?sim` exposes `window.__game`. Neither touches the real daily attempt.

## Where things are

- `src/world.js`: the simulation: floors, spawns, pods, challenges, endless.
- `src/game.js`: the screen state machine (lab, fight, pick, reel, result).
- `src/augments.js`: item data and stat stacking. Items are still called augments in code.
- `src/combat.js` and `src/shots.js`: hits, hooks, reactions, projectiles.
- `src/offers.js`: reel, pod and reward offers.
- `src/challenges.js`, `src/pods.js`, `src/waves.js`: event and pacing data.
- `src/ui/`: DOM screens.
- `src/render/`: the canvas.
- `tools/playtest_report.mjs`: headless bot playtests.

## Design docs (current)

**Until launch, start with `docs/2026-11-22-launch-plan.md`** (Mathew 2026-11-22: feature freeze; no new mechanics; work the launch blockers in order). Then `docs/ROADMAP.md`.

**`docs/ROADMAP.md`** It is the overall plan (Mathew, 2026-11-09): what the finished game is, the principles every slice must pass, and the phases in order (stabilise, lab career, Archive and Bestiary, run decisions, breadth, mastery, ship basics). Find your slice there before you build, and update it when the slice lands. The docs below are the detailed designs for slices already under way.

1. `docs/2026-11-01-item-pipeline-design.md` is the active design. It holds the build slices; slices 1, 1b (orientation tank) and 2 are done, 2b (visible items) is next.
2. `docs/2026-10-27-composable-items-augments-design.md` still governs composition, proc limits, presentation and test gates. Item sections are superseded by (1).
3. `docs/2026-10-28-rarity-and-recognition-design.md` covers the Anomaly / specimen-file result screen.
4. `docs/2026-11-02-build-variety-design.md` holds the build-variety slices: V1 (boss-floor adds), V2 (status buildup: rupture and toxin) and V2b (dash) are done; V3 (armour and shredder) is next.
5. `docs/2026-11-03-element-families-design.md` is the next build-and-boss rework (draft): commitment-scaled boss layers, Cryo gets a role, Kinetic items amplify your family. Readability and item fixes from the 2026-11-03 playtest are done (`docs/cycles/2026-11-03-readability.md`).
6. `docs/2026-11-09-daily-roguelite-quality-design.md` sets the direction (Mathew 2026-11-08): a daily roguelite for roguelike players, with many picks kept and items that change how you attack. Slices S1–S4, S6 (element statuses, commitment curve) and S6b (visible DoT, every dispensary roll paced like the first) are done; S7 (featured items) and S8 (onboarding) are next. It supersedes 2b (visible items on the diver), which is no longer a priority.

7. `docs/2026-11-18-visual-overhaul-plan.md` is the visual overhaul (slices V0–V8), approved by Mathew 2026-11-18. The diver stays mint. V4 (corner-panel HUD, no minimap) and a first V2 light pass are done; its Progress section says what is next.
8. **Art comes from Gemini (Mathew 2026-12-07):** sprites, new animations and the store images are generated with Gemini's image model (Nano Banana), with our own live sheets as reference images. Run it headless with `~/.local/bin/agy -p "…"`; its `image-generator` subagent saves the files. Claude writes briefs, then crops, scales, palette-checks and wires the results. Claude never hand-draws or code-draws pixels. Mathew approves each sheet on `diver-review.html` before it goes live. This replaces the pixel-by-pixel plan in `docs/2026-11-22-diver-cleanup-pass.md`; its §3 channel palette and its checks (colours, mint %, grip slot, 1 px outline) still apply.

Older docs and handoffs in `docs/` are history, not instructions.

## Rules

- **Determinism:** the same day and the same picks give the same run. Randomness only comes from `rngFor(seedKey, label)`; never `Math.random` or `Date` in the sim.
- **Identity:** the hero is the mint containment-suit diver.
- **No emojis in game.** Use sprites or code-drawn shapes.
- **No hints on cards.** No synergy hints or "best pick" guidance. Cards show the item's real numbers.
- **Balance:** never loosen a balance bound to hide a regression.

## Workflow

- One branch: `main`. Old branches survive as `archive/*` tags.
- Build in small playable slices. Each slice:
  - lands with tests;
  - passes `verify_build.mjs`;
  - gets a phone playtest target.
- Mathew decides fun by playtesting. For design questions, propose an answer borrowed from games that solved the same problem, cite them, and mark it provisional. Don't interview him.
