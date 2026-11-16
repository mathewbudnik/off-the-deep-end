# Into the Deep / Daily Lab: Autonomous Build & Iteration Loop

The working protocol for Claude Code / Codex Astra to autonomously iterate, build, test, and polish *Into the Deep*.

Every autonomous loop iteration reads this file and `docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md`, executes **ONE** discrete task, runs the verification gate (`node --test` + `node tools/verify_build.mjs`), commits cleanly with Git, logs to `docs/agent-handoff.md`, and loops to the next task.

---

## 1. Ground Truth & Core Directive from Mathew

Mathew provided critical, non-negotiable feedback and authored the **Into the Deep Master GDD**:
1. **Protagonist Identity**: The player character is **strictly the Seafoam / Mint Containment Suit Diver** (`hero/hero_s0_*`). The octopus was only a design reference to the prototype and is NOT the character.
2. **Kill the Floating Dots**: Remove `DOT_COLOUR` circles hovering around the character (`src/render/hero.js`). Mutations must be actual suit stage evolutions (`stage1_*`, `stage2_*`, `stage3_*`) and weapon overlays.
3. **Directional Skill-Shot Firing (Paradigm 2)**: Replace auto-targeting in `src/world.js`. Darts fire along the diver's swimming heading, with smart front-arc magnetism ($\pm 25^\circ$) curving into enemy centers. No blind rear auto-homing.
4. **Arena Pacing & Encounter Density**: Eliminate the barren 360×640 void. Open Floor 1 immediately with a burst pack of 4–5 swarmers rushing from the bulkheads.
5. **The 3-Card Slot-Reel Draft**: Replace the overwhelming 12-card math store with a 3-card rolling slot-machine draft with rising WebAudio pitch clicks (`audio.playReelTick`) and sequential lock chimes (`audio.playReelLock`). 1-tap start.
6. **The Daily Autopsy Screen**: On death, `src/ui/result.js` deconstructs the run: reveals the day's boss strain, intended elemental counter, and what the player drafted.

---

## 2. The 5-Task Execution Roadmap

Execute these tasks in order. Commit after each task passes all tests:

### 🎯 Task 1: Directional Shooting System Rework (`src/world.js`)
- **Action**: In `fireAtTarget` / `autoFire`:
  - When firing, compute trajectory along `world.moveFacing` (or touch vector).
  - Check for enemies within $\pm 25^\circ$ of the forward vector. If found, subtly curve velocity vector toward the nearest enemy center within that cone.
  - If no target in the cone, fire straight forward.
  - Eliminate auto-targeting enemies behind or perpendicular to movement.
- **Test Integrity**: Ensure all headless tests in `tests/world.test.js` pass.

### 🧬 Task 2: Eliminate Floating Mutation Dots (`src/render/hero.js`)
- **Action**: 
  - Delete `DOT_COLOUR` fallback circle rendering (`ctx.arc(p.x + DOT_AT[slot][0], ...)`).
  - Wire suit evolution stages (`hero/stage1_*`, `hero/stage2_*`, `hero/stage3_*`) based on augment count.
  - Wire `hero_weapon_dartgun.png` and `hero_muzzle_spark.png` into the render pass.
- **Test Integrity**: Verify `render.test.js` (45 tests pass, zero unmapped hex colors).

### 🎰 Task 3: Opening 3-Card Slot-Reel Draft (`src/ui/lab.js`)
- **Action**:
  - Replace the 12-card tray with the 3-card rolling reel.
  - Wire rising pitch ticks (`audio.playReelTick`), sequential lock chimes (`audio.playReelLock`).
  - Selecting 1 of the 3 cards immediately equips it and transitions straight to Floor 1.
- **Test Integrity**: Verify audio and UI tests pass.

### 🌊 Task 4: Encounter Density & Burst Spawning (`src/waves.js`, `src/world.js`)
- **Action**:
  - Open Floor 1 on frame 0 with an immediate burst pack of 4–5 swarmers.
  - Align entity collision geometry to Section 4.1 of the Master GDD (Player hurtbox radius 9px, pushbox radius 8px; swarmer hurtbox 10px; runner hurtbox 8px; lunger hurtbox 14px).
- **Test Integrity**: Verify `balance.test.js` and `world.test.js`.

### 🔬 Task 5: Daily Autopsy Screen (`src/ui/result.js`)
- **Action**:
  - In `renderResult` / `showResult`:
  - On run failure, render the classified autopsy report:
    `EXPERIMENT TERMINATED. Today's Boss: [BOSS STRAIN]. Intended Counter: [ELEMENTAL COUNTER]. You drafted: [DRAFTED SYNERGIES].`
  - On run victory, render the spoiler-free emoji share card (`INTO THE DEEP #SEED 🤿 DIVE SOLVED 🏆`).
- **Test Integrity**: Verify result UI tests.

---

## 3. The Autonomous Iteration Protocol (The Loop)

Claude executes this loop sequentially:

```mermaid
flowchart TD
    A["1. Read CLAUDE-GAMEPLAY-REWORK-HANDOFF.md"] --> B["2. Pick Next Incomplete Task (Tasks 1-5)"]
    B --> C["3. Implement Code Changes in src/ and tests/"]
    C --> D["4. Run Verification Suite:<br/>node --test && node tools/verify_build.mjs"]
    D -->|Fails| E["Debug & Fix Regressions"]
    E --> D
    D -->|Passes 100%| F["5. Git Commit with Clean SemVer Message"]
    F --> G["6. Append Log to docs/agent-handoff.md"]
    G --> H{"All 5 Tasks Complete?"}
    H -->|No| B
    H -->|Yes| I["7. Run Full Benchmark & Present Final Summary"]
```

### Verification Gate Commands (Must be run before every commit):
```bash
export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"

# 1. Run all unit tests (must pass 371+):
node --test

# 2. Run simulation benchmark (must achieve 10/10 Tier 3+ runs):
node tools/verify_build.mjs

# 3. Check art integrity:
python3 tools/verify_art_guardrails.py
```

### Git Commit Convention:
Claude commits changes with descriptive messages:
- `feat(combat): implement paradigm 2 directional shooting with front-arc magnetism`
- `refactor(render): eliminate floating mutation dots and wire suit evolution stages`
- `feat(ui): implement opening 3-card slot-reel draft with instant launch`
- `feat(waves): add burst swarmer pack on floor 1 start and tune hitboxes`
- `feat(ui): implement daily autopsy screen and spoiler-free share card`
