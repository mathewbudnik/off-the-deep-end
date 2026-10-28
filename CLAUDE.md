# CLAUDE INSTRUCTION & PROJECT MEMORY: INTO THE DEEP

> **CRITICAL DIRECTIVE FOR CLAUDE / CODEX**:
> Welcome back! When credits refresh or this workspace resumes, **START HERE**.
> 
> Primary Actionable Blueprint: 👉 **`docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md`**  
> Autonomous Execution Loop: 👉 **`docs/OVERNIGHT-LOOP.md`**  
> Shared Progress Log: 👉 **`docs/agent-handoff.md`**

---

## 1. Project Ground Truth & Non-Negotiables from Mathew

1. **Protagonist Identity**: The player character is **strictly the Seafoam / Mint Containment Suit Diver** (`assets/hero/hero_s0_*`). The octopus was only a prototype reference and is NOT the character.
2. **Kill the Floating Dots**: Remove `DOT_COLOUR` fallback circle rendering in `src/render/hero.js`. Mutations must be full-body suit evolution stages (`stage1_*`, `stage2_*`, `stage3_*`) and held weapon overlays.
3. **Nearest-Enemy Auto-Aim**: Darts auto-fire straight at the nearest living enemy (no homing, no swim-direction cone); the skill is movement and kiting. (Mathew, 2026-10-27 playtest)
4. **Arena Pacing & Encounter Density**: Eliminate the empty 360×640 void. Open Floor 1 immediately with a burst pack of 4–5 swarmers rushing from bulkheads.
5. **The 3-Card Slot-Reel Draft**: Replace the 12-card math store in `src/ui/lab.js` with a 3-card rolling slot-machine draft with rising WebAudio pitch clicks (`audio.playReelTick`) and sequential lock chimes (`audio.playReelLock`). 1-tap start.
6. **The Daily Autopsy Screen**: On death, `src/ui/result.js` reveals the classified autopsy: today's boss strain, intended elemental counter, and what the player drafted.

---

## 2. Environment & Verification Gate

Run with Node v24.14.0:
```bash
export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"

# Run unit tests (371+ passing):
node --test

# Run full simulation benchmark (10/10 Tier 3+ required):
node tools/verify_build.mjs

# Audit art assets (106/106 clean):
python3 tools/verify_art_guardrails.py
```

---

## 3. Autonomous Execution Protocol

When instructed to build or loop, execute the tasks in `docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md` in sequence:
1. **Task 1**: Nearest-enemy auto-aim (done, playtest fixes plan)
2. **Task 2**: Eliminate Floating Mutation Dots (`src/render/hero.js`)
3. **Task 3**: Opening 3-Card Slot-Reel Draft (`src/ui/lab.js`)
4. **Task 4**: Encounter Density & Burst Spawning (`src/waves.js`, `src/world.js`)
5. **Task 5**: Daily Autopsy Screen (`src/ui/result.js`)

For each task:
- Implement in `src/` and `tests/`.
- Verify with `node --test` and `node tools/verify_build.mjs`.
- Commit cleanly via Git (`git commit -m "feat(...): ..."`).
- Append a concise update to `docs/agent-handoff.md`.
- Proceed to the next task.
