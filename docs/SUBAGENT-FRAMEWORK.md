# Sub-Agent Driven Development (SADD) Framework: Daily Lab

A concrete, production-grade autonomous iteration architecture for game development.

Uses an **Architect Model (High-Tier / "Expensive")** for holistic planning, telemetry auditing, and task boundary definition, and **Worker Sub-Agents (Fast / "Cheap")** for atomic implementations and test-driven verification.

---

## 1. The Multi-Tier Sub-Agent Hierarchy

```
┌────────────────────────────────────────────────────────────────────────┐
│                      ARCHITECT AGENT (High-Tier)                       │
│   e.g. Claude Sonnet 5.5 / Opus 4.5 / GPT-5 / o3 / Gemini Pro          │
│                                                                        │
│  - Plays headless sim (?sim harness) & reviews telemetry               │
│  - Audits 6 Game Pillars (Pacing, Juice, Visuals, Draft, Sound, Perf) │
│  - Generates 1 Bounded Micro-Task Work Order with Acceptance Criteria  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Bounded Work Order
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                       WORKER AGENT (Fast-Tier)                         │
│   e.g. Claude 5.5 Haiku / GPT-5-mini / o3-mini / Gemini Flash          │
│                                                                        │
│  - Touches MAX 2 files specified in the work order                     │
│  - Runs `npm test` after every change                                  │
│  - Max 2 fix attempts; auto-reverts on failure (`git checkout -- .`)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Passes Unit Tests
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      VERIFIER HARNESS (Automated)                      │
│  - Runs `simulateRun` across 10 benchmark seeds                        │
│  - Verifies zero regressions (260/260 tests green)                     │
│  - Checks performance budget (<4ms update, <4ms draw)                  │
│  - Creates clean git commit & logs telemetry                           │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. The 6 Non-Negotiable Game Pillars & Quality Bar

Every iteration is scored (1 to 5) against these pillars. An iteration that reduces any pillar score is automatically reverted.

| Pillar | Quality Standard | Automated Telemetry / Check |
|---|---|---|
| **1. Kinetic Darts & Weapons** | Straight velocity vectors `(vx, vy)`, visible held weapon, recoil spark. Homing is an ability only. | Projectile telemetry: `Math.hypot(vx, vy) >= 300`, straight trajectory. |
| **2. Visceral Combat Juice** | 2-frame hitstop on kills, 6-frame on elites. Flinch animation + white flash + knockback impulse on damage. Screen shake budgeted by player chaos. | `events.kills` triggers `freezeAfter` in `feel.js`; `e.stunT > 0` triggers `flinch`. |
| **3. Dopamine Draft & Reactions** | Slot-reel spinning cards with rising pitch audio. Punchy 3–5 word action verbs. Screen-wide celebration banners on synergies. | Card transition animation length <= 1.2s; reaction banners fire in `events.firstReaction`. |
| **4. Character & Locomotion** | Dual-vector orientation: aim direction controls facing, movement controls velocity (no moonwalking). Augment pieces visually attach. | `world.facing` decoupled from `input.mx < 0`; sprite animations run at >= 8 FPS. |
| **5. Addicting Pacing & Rhythm** | Controlled, readable combat. Player ~150 units/s, grunts ~70 units/s. Escalates into frenzy in final 10s of each tier. | Autopilot kiting survival in `simulateRun` achieves 40–60% tier 3 reach on benchmark seeds. |
| **6. Audio & Atmosphere** | Theme music at 0.85 menu, 0.65 combat with 1.2s ramp. Sound effects cut through clearly without being masked. | `audio.js` volume clamp tests pass; lazy user-gesture playback. |

---

## 3. Strict Guardrails & Rollback Mechanism

1. **Max 2 Files Rule**: A Worker sub-agent may NEVER modify more than 2 code files in a single micro-task. Broad cross-cutting refactors are strictly forbidden.
2. **Zero Regression Test Bar**: `npm test` must output `ℹ pass 260` (or higher), `ℹ fail 0`. Any failure reverts the work.
3. **Automated Rollback Rule**:
   ```bash
   # If an implementation fails tests after 2 attempts:
   git checkout -- src/ tests/
   git clean -fd src/ tests/
   ```
4. **Ownership Boundaries**:
   - `src/`, `tests/`, `index.html` → Implementer / Claude / Codex.
   - `assets/` → Gemini (art, sprites, slices, manifest).
   - `docs/agent-handoff.md` → Shared log (append only).

---

## 4. Automated Verification Script (`tools/verify_build.mjs`)

This script can be executed by the Verifier to guarantee build stability:

```javascript
// tools/verify_build.mjs
import { simulateRun } from "../src/harness.js";
import { execSync } from "node:child_process";

console.log("== 1. Running Unit Test Suite ==");
execSync("npm test", { stdio: "inherit" });

console.log("== 2. Running 10-Seed Simulation Benchmark ==");
const SEEDS = [1, 2, 3, 5, 7, 11, 13, 17, 19, 23];
let clears = 0, totalKills = 0;
for (const s of SEEDS) {
  const r = simulateRun("2026-10-25", "greedyCheap", s);
  if (r.tierReached >= 3) clears++;
  totalKills += r.kills;
}
console.log(`Benchmark Results: ${clears}/10 reached Tier 3+, Total Kills: ${totalKills}`);
if (clears < 3) {
  console.error("FAIL: Build severely underperformed benchmark survival threshold.");
  process.exit(1);
}
console.log("SUCCESS: All verification gates passed cleanly.");
```

---

## 5. Execution Backlog (Phased Roadmap)

### Phase 1: Core Kinematics & Bullet Physics
- [ ] **Task 1.1**: Straight projectile darts with `vx, vy` velocity in `src/world.js` and `src/combat.js`.
- [ ] **Task 1.2**: Dual-vector orientation in `src/world.js` and `src/render/hero.js` (aim vector vs movement vector).
- [ ] **Task 1.3**: Visible held weapon sprite with recoil kickback in `src/render/hero.js`.
- [ ] **Task 1.4**: Speed and pacing calibration in `src/balance.js` (tune player, enemy, and dart speeds).

### Phase 2: Visceral Combat Juice & Impact
- [ ] **Task 2.1**: Hitstop freeze frames (2f on kill, 6f on elite/reaction) in `src/render/feel.js`.
- [ ] **Task 2.2**: White damage flash shader and knockback impulse in `src/render/draw.js`.
- [ ] **Task 2.3**: Procedural squash & stretch matrix transform on enemy hits and lunges in `src/render/draw.js`.
- [ ] **Task 2.4**: Player hurt visual feedback: red screen vignette and invulnerability blink in `src/render/draw.js`.

### Phase 3: The Dopamine Slot-Reel Draft Experience
- [ ] **Task 3.1**: Slot-reel spinning card animation with staggered lock-in in `src/ui/lab.js` and `src/ui/shop.js`.
- [ ] **Task 3.2**: Punchy action-verb headlines and deadpan one-liners in augment cards.
- [ ] **Task 3.3**: Full-screen reaction banners when synergy pairs fire in `src/main.js`.
- [ ] **Task 3.4**: Augment paper-doll attachments verified on hero slots (`assets/hero/piece_<id>.png`).

### Phase 4: Audio Harmony & Boss Spectacle
- [ ] **Task 4.1**: Music volume rebalance: 0.85 in menus, 0.65 in runs, 1.2s smooth ramp in `src/audio.js`.
- [ ] **Task 4.2**: Leviathan Boss visual telegraphed attacks and tentacle crawl timing in `src/render/draw.js`.
- [ ] **Task 4.3**: End-of-run share card generator with mutant portrait and stats in `src/ui/result.js`.
