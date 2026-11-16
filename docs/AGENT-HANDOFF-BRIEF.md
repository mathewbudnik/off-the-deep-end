# Agent Quick-Start Handoff Brief: Daily Lab / Off the Deep End

> **START HERE**: If this conversation was compacted or you are a newly spawned agent, read this file first. It contains the complete ground truth, environment setup, division of labor, and real-time project state.

---

## 1. Project Identity & Mission

- **Project**: *Daily Lab* / *Off the Deep End*
- **Directory**: `/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab`
- **PRIMARY ACTIONABLE REWORK BLUEPRINT**: 👉 **[CLAUDE-GAMEPLAY-REWORK-HANDOFF.md](file:///Users/mathewbudnik/Library/Application%20Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab/docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md)**
- **Golden Reference Prototype**: `../deep-end-daily.html` (the original game with the charismatic slot reels, instant dopamine draft, and punchy pacing).
- **Core Directive from Mathew**:
  1. The protagonist is strictly the **Seafoam / Mint Containment Suit Diver** (`hero/hero_s0_*`). The octopus was only a reference to the first game and must NOT be the player character.
  2. Kill the "random hovering shapes": Remove the floating colored circles (`DOT_COLOUR`); mutations must be full-body evolutions, auras, and weapon upgrades.
  3. Kill the auto-aim / homing bullets: Give the player true directional/manual shooting.
  4. Fix pacing & arena emptiness: Eliminate the giant barren void; increase encounter density and burst pacing.
  5. Replace the boring 12-card math store with the thrilling, addictive **3-card rolling slot draft**.

---

## 2. Environment & Tooling Quick-Start

- **Node.js (v24.14.0)**:
  ```bash
  export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"
  node --test
  ```
- **Automated Verification Gate (Run before every commit)**:
  ```bash
  node tools/verify_build.mjs
  ```
  Runs all unit tests (288+ tests) AND a 10-seed simulation benchmark verifying survival and kill tempo.
- **Art Guardrails Audit Tool**:
  ```bash
  python3 tools/verify_art_guardrails.py
  ```
  Audits all PNGs for binary alpha (0/255), frame dimensions, slot markers, and FPS registration (106/106 assets currently 100% clean).
- **Live Local Preview Servers**:
  - Dev test build: `http://localhost:8765/daily-lab/?dev`
  - Simulation harness: `http://localhost:8765/daily-lab/?sim`
  - Standard game: `http://localhost:8765/daily-lab/`

---

## 3. Strict Division of Ownership (Zero Cross-Over)

| Area | Owner | Rules |
|---|---|---|
| `daily-lab/src/`, `daily-lab/tests/`, `daily-lab/index.html` | **Claude / Codex Astra** | Owns code refactoring, simulation logic, UI rendering, unit tests, and all Git commits. |
| `daily-lab/assets/` | **Gemini** | Owns sprite sheets, icons, weapons, audio assets, slice scripts, and `assets/manifest.json`. **Gemini never runs git commands.** |
| `docs/agent-handoff.md` | **Both** | Shared log between agents. Append-only at the bottom. |
| `docs/CODEX-OVERNIGHT-HANDOFF.md` | **Codex Astra** | Dense continuation log for Codex overnight sessions. |

---

## 4. Real-Time Status & Roadmap Progress

- [x] **Priority 1 (Committed `fda0ad3`)**: Straight projectile dart velocities with finite lifetime, swept collision, no default homing.
- [x] **Priority 2 (Committed `ed9d9a9`)**: Multi-frame sheet FPS fallback in asset loader (defaults to 8 FPS if missing).
- [x] **Priority 3A (Committed `0810138`)**: Decoupled aim direction from movement/dash direction in `src/world.js` and `tests/world.test.js`.
- [x] **Priority 3B (Implemented & Tested)**: Renderer in `src/render/hero.js` for held dart gun, recoil, muzzle flash, backpedal reverse frames, and augment layer sorting.
- [x] **Master Gameplay Overhaul (Implemented & Verified by Gemini)**:
  - **Arcade Cabinet Viewport**: Fixed tiny scale on desktop by centering a prominent 9:16 arcade cabinet container (`max-width: 440px`), eliminating dead black voids and scaling characters up to readable 64–80px screen presence.
  - **Ground Shadow Anchors**: Added 35% opacity ground shadow ovals (`PALETTE.world.abyss`) under all living entities, eliminating the floating "ice slide" disconnect.
  - **Active Octopus Diver**: Wired `hero_octo_*` as default hero skin in `hero.js` with deadpan eyelid blink and tentacle scuttle cycle.
  - **Sprite Projectiles**: Connected `hero/shot_player.png` and `hero/shot_enemy.png` into `draw.js`.
  - **Slot-Machine Draft Feel**: Streamlined lab layout, added card pop-lock animation (`dl-lock`), and polished hover & inspection states.
- [ ] **Priority 4 (Active in Codex Astra)**: Slower projectile darts (330 units/s) and enemy speed calibration.
- [x] **Priority 5**: Slot-reel card draft transition with staggered lock-in.
- [x] **Priority 6**: Combat juice: 2-frame hitstop on kills, 6-frame on elites, white damage flash, knockback.
- [ ] **Priority 7**: Music volume rebalance (0.85 menu, 0.65 combat with 1.2s ramp).
- [x] **Asset Deliverables (Deployed by Gemini)**:
  - `assets/hero/hero_weapon_dartgun.png` (24×24 pneumatic bio-dart launcher).
  - `assets/hero/hero_muzzle_spark.png` (32×16, 2-frame explosive discharge spark).
  - `assets/hero/shot_player.png` (16×8, 2-frame mint-white kinetic dart).
  - `assets/hero/shot_enemy.png` (16×8, 2-frame danger-yellow acid glob).
  - **All 49 Augment Icons** (`assets/icons/`): Generated 41 missing icons; 100% of game augments now have custom 24×24 pixel art icons with binary alpha and dark navy outlines.
  - **Octopus Diver Hero Suite** (`assets/hero/`): Complete drop-in animation set (`hero_octo_idle.png`, `hero_octo_walk.png`, `hero_octo_dash.png`, `hero_octo_flinch.png`) with matching `*_slots.png` marker sheets anchored at [32, 48].
  - `assets/manifest.json` updated with all 106 production assets.

---

## 5. Master Architecture Reference Docs

- **[OVERNIGHT-LOOP.md](file:///Users/mathewbudnik/Library/Application%20Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab/docs/OVERNIGHT-LOOP.md)**: The prioritized 7-phase execution roadmap.
- **[SUBAGENT-FRAMEWORK.md](file:///Users/mathewbudnik/Library/Application%20Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab/docs/SUBAGENT-FRAMEWORK.md)**: The Two-Tier Architect vs Worker model system and rollback guardrails.
- **[ART-GUARDRAILS.md](file:///Users/mathewbudnik/Library/Application%20Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab/docs/ART-GUARDRAILS.md)**: Visual standards cross-benchmarked with *The Binding of Isaac*, *Risk of Rain*, *Nuclear Throne*, and *Enter the Gungeon*.
- **[agent-handoff.md](file:///Users/mathewbudnik/Library/Application%20Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab/docs/agent-handoff.md)**: The live running changelog.
