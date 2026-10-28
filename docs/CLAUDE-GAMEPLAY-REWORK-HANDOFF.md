# INTO THE DEEP: Master Gameplay & Technical Rework Blueprint
## *Combined Master GDD & Handoff Specification for Claude / Codex*

> **CRITICAL DIRECTIVE FOR CLAUDE / CODEX**:
> Mathew reviewed the current Daily Lab build and provided direct, uncompromising feedback: the game is currently boring, barren, lacks arcade hook, and suffered from regressions (accidental octopus skin, floating mutation dots, auto-aiming bullets, and an overwhelming 12-card math store).
> In response, Mathew created the **"Into the Deep" Master GDD**.
> This document combines Mathew's Master Game Design Document with our current technical implementation, asset pipeline, and codebase architecture. This is your definitive engineering blueprint to transform the game into an addictive, fast-paced daily roguelike.

---

## 1. Executive Vision: The "Wordle of Roguelikes" Loop

**Into the Deep** is a high-intensity, daily-seeded action roguelike designed as a **3-minute morning ritual** on mobile and PC.

Every player across the globe shares the exact same daily seed. Every seed contains a hidden **"Synergy of the Day"**—an intentional elemental/mechanical counter to that day's boss.

```mermaid
flowchart TD
    A["Title Screen: Classified Briefing<br/>Daily Seed #142 + Cryptic Boss Intel"] --> B["Opening 3-Card Slot-Reel Draft<br/>(Pick 1 of 3 Synergy Starters)"]
    B --> C["Floor Gauntlet: 3 Tiers (30s each)<br/>Encounter density, mid-run crash pods"]
    C -->|Death| D["Daily Autopsy Screen 🔬<br/>Reveals the Boss Counter & Missed Connections"]
    C -->|Victory| E["Grand Daily Boss Slain! 🏆<br/>'DIVE SOLVED' Share Card Generated"]
    E --> F["Optional Endless Mode<br/>(Distorted abyss, mutating elite bosses, high score flex)"]
```

### 1.1 Metagame Rules
* **Session Length:** Exactly 3–4 minutes from initial tap to Daily Boss defeat.
* **The Single-Shot Contract:** 1 official ranked attempt per calendar day.
* **The "Lab Autopsy" (Fail State in `src/ui/result.js`):** On defeat, the game does not shame the player. It reveals the classified autopsy:
  > *"EXPERIMENT TERMINATED. Today's Boss was [THE SENTINEL: Plating → Barrier → Flesh]. Intended Counter: Radiation + Nanites. You drafted pure Static."*
  This turns defeat into an "Aha!" epiphany that drives daily retention.
* **The "Dive Solved" Share Card:** A clean, spoiler-free status card formatted for Discord and social sharing:
  ```text
  INTO THE DEEP #142 🤿
  Result: DIVE SOLVED 🏆 (02:44)
  Counter: RADIATION + NANITES
  Endless: Reached Tier 14 (Mutant Sentinel)
  [🟩 ☢️ 🦠 🏆 💀]
  ```

---

## 2. Mathew's Direct Playtest Critique & What Went Wrong

### 2.1 The Critique
> *"I'm not really satisfied with what we applied. I see some of the sprites being applied, but I'm not sure why the octopus came back. The octopus was never supposed to come back. I was just referencing the first game. I wanted our seafoam diver character to be the main character.*
>
> *All the items that are being applied to the octopus are weird. They don't look like mutations; they just look like random shapes hovering over our main character.*
>
> *The bullets again are still homing; they're not just being shot. I think we need to rework the movement system and everything entirely as well.*
>
> *I'm not a fan of the menu. The game does not hook you; it is boring. It's boring, it's underwhelming, it doesn't have nearly enough. I just want to create what I told you in the last prompt, but into a file that I can hand to Claude later."*

### 2.2 Root Cause Analysis from Playtest Capture
1. **Character Identity Regression (Fixed by Gemini)**:
   - Gemini misconstrued Mathew's reference to the original prototype and activated `hero_octo_*`. The protagonist is strictly the **Seafoam / Mint Containment Suit Diver** (`assets/hero/hero_s0_*`). Reverted in `src/render/hero.js` to default `skin = "diver"`.
2. **"Random Hovering Shapes" (The Mutation Bug)**:
   - In `src/render/hero.js`, `fallback(ctx, p, layers)` renders raw `DOT_COLOUR[slot]` circles (`ctx.arc(p.x + DOT_AT[slot][0], ...)`). In-game, these look like detached pimples floating around the diver instead of true biological mutations.
3. **The "Homing" / Auto-Aim Bullets**:
   - In `src/world.js`, `fireAtTarget(world, s, target)` automatically tracks `nearestEnemy(world, p)`. The player cannot aim; holding WASD auto-spits darts at enemies behind or beside the diver. There is zero aiming agency or skill expression.
4. **The Empty "Football Field" Arena**:
   - The arena is 360×640 units of static blue tiles. Initial waves only spawn 1–2 swarmers far off at the edges. The player wanders across empty tiles for 15 seconds waiting for combat to begin.
5. **The 12-Card Math Store**:
   - `showLab` opens with 12 cramped cards, credit arithmetic, drag-and-drop targets, and a 20-second panic clock. It is an overwhelming chore that paralyzes players before they even take a step.

---

## 3. Perspective, Locomotion & Controls: The 1-Thumb Architecture

### 3.1 The Death of Isometric & Virtual Joysticks
* **Camera Perspective:** **Crisp Top-Down 2D** (Orthographic flat Cartesian plane). Eliminates all isometric height ambiguity; every collision is 100% fair and visually true.
* **The Mobile 1-Thumb Revolution (`src/input.js`):**
  * **Zero on-screen buttons:** No static joystick base, no on-screen dash button.
  * **Relative Vector Drag:** Touching anywhere on the screen anchors the touch center. Dragging 8–50px glides the diver smoothly in that direction.
  * **Swipe-to-Dash:** A swift thumb flick (>600px/s gesture over >35px) triggers the evasive water-jet dash with invulnerability frames.
* **PC Parity:** WASD or mouse follower to glide; `Spacebar` or `Right-Click` to dash.

### 3.2 Shooting Paradigm: Paradigm 2 (Forward-Facing Directional Lock + Smart Front-Arc Magnetism) (superseded by docs/2026-10-27-daily-lab-playtest-fixes-design.md §3)
* **The Rule:** The diver **continuously fires straight along their swimming / movement heading**.
* **Smart Front-Arc Target Magnetism (±25°):** If an enemy is within 25 degrees of the diver's forward travel vector, projectiles subtly magnetize toward that enemy's center, ensuring crisp hits without requiring a second aiming thumb.
* **No Blind Homing:** Shots will **never** fire backward or sideways away from the diver's travel direction (unless modified by specific augments like *Afterburner*).

---

## 4. Combat Geometry, Hitboxes & Frame Tuning

To guarantee absolute fairness during a daily one-shot run, collision geometry follows the **Generous Evasion Principle**.

```text
             ┌──────────────────────────────────────────────┐
             │            VISUAL SPRITE FRAME               │
             │                 (64 x 64 px)                 │
             │                                              │
             │          ┌────────────────────────┐          │
             │          │     SOLID PUSHBOX      │          │
             │          │      (Radius: 8px)     │          │
             │          └────────────────────────┘          │
             │                                              │
             │     ┌──────────────────────────────────┐     │
             │     │         PLAYER HURTBOX           │     │
             │     │  (Radius: 9px — Generous 30%     │     │
             │     │   smaller than visual sprite)    │     │
             │     └──────────────────────────────────┘     │
             └──────────────────────────────────────────────┘
```

### 4.1 Hitbox & Hurtbox Dimension Matrix
| Entity | Visual Sprite | Hurtbox (Takes Damage) | Pushbox (Physics Collision) | Attack Hitbox (Deals Damage) |
| :--- | :--- | :--- | :--- | :--- |
| **Player Diver** | 64×64 px | **Radius: 9 px** (Centred at feet) | Radius: 8 px | — |
| **Player Dart** | 16×8 px | — | — | **Capsule: 18×6 px** (Generous) |
| **Swarmer (Grunt)** | 32×32 px | Radius: 10 px | Radius: 9 px | Radius: 10 px (Contact) |
| **Runner (Stalker)**| 32×32 px | Radius: 8 px | Radius: 7 px | Radius: 8 px (Contact) |
| **Lunger (Brute)** | 48×48 px | Radius: 14 px | Radius: 12 px | **Cone: 26 px** during lunge |
| **Daily Boss** | 96×96 px | Radius: 32 px | Radius: 28 px | Phase-dependent |

### 4.2 Dash Mechanics: Base vs. Weaponized "Shield of Cthulhu"
* **Base Dash:**
  * **Duration:** 0.18 seconds.
  * **Speed:** 3.0× base move speed (375 units/s).
  * **Collision:** **Intangible (I-Frames).** Pass directly through enemy hurtboxes and projectiles without taking damage.
* **Weaponized Dash (Terraria "Shield of Cthulhu" Augments — e.g., *Twitch Reflex / Quake Boots*):**
  * When dashing into an enemy, the diver does **not** take damage.
  * Triggers an immediate impact: deals $3\times$ base hit damage, inflicts heavy knockback (60 units), and micro-freezes the screen for 4 frames.

### 4.3 Game Juice & Impact Feedback
* **Hitstop (Micro-Freeze):**
  * Normal enemy kill: **2 frames (33ms)** freeze.
  * Elite / Boss hit: **4 frames (66ms)** freeze.
  * Player takes damage: **6 frames (100ms)** freeze + directional camera trauma kick.
* **Visual Hit Reaction (Flinch):** Enemies flash solid white for 2 frames and squash $15\%$ perpendicular to the hit angle.

---

## 5. The 3-Card Slot-Reel Draft & Economy Overhaul

### 5.1 Death of the 12-Card Math Shop
* **Problem:** The previous build dropped players into an overwhelming 12-card tray with credit currency math, drag handles, and a 20-second panic countdown.
* **Solution:** **Eliminate the 12-card opening store completely.** Zero currency calculations before round 1.

### 5.2 The Opening 3-Card Slot-Reel Hook
Before diving into Floor 1, the player experiences the beloved slot-reel draft:
1. Three large, glowing mutation cards roll onto the screen with rising WebAudio pitch clicks (`audio.playReelTick`).
2. Cards lock into place left-to-right with a heavy *THUD* chime (`audio.playReelLock`).
3. The 3 cards represent **3 distinct tactical branches** for the day's seed:
   - **Offer A:** Primary Element starter (e.g., *Smoldering Spit* — Plasma)
   - **Offer B:** Kinetic/Crowd Control starter (e.g., *Needle Nose* — Pierce/Nanites)
   - **Offer C:** Defensive/Mobility starter (e.g., *Jet Heels* — Speed/Dash)
4. **1-Tap Selection:** Tap one card. The diver's suit instantly flashes with the mutation and drops into Floor 1.

### 5.3 Mid-Run Supply Pods (Streamlined In-Game Drafting)
* Instead of pausing for a store between every tier, **Supply Pods crash into the arena mid-fight** at seeded times (1 pod per tier).
* Standing inside the pod's illuminated landing zone for 1.2s opens a quick **Pick-1-of-3 overlay** (game pauses). 
* Select 1 of 3 augments and immediately resume combat. Zero wallet arithmetic required.

---

## 6. The "Connections" Matrix: Elements, Layers & Boss Counters

### 6.1 The 5 Elements & Status Effects
1. **Plasma (🔥 - Warm Amber/Orange):** Deals fire damage over time. Shreds **Flesh**.
2. **Radiation (☢️ - Toxic Lime/Emerald):** Decays armor plating. Shreds **Plating**.
3. **Nanites (🦠 - Electric Violet/Purple):** Eats shielding and jumps to adjacent foes. Shreds **Barriers**.
4. **Gravity (🕳️ - Abyssal Navy/Black):** Pulls enemies into a vortex and staggers. Shreds **Swarms**.
5. **Cryo (🧊 - Crisp Cyan/White):** Slows enemy movement by 35%, stacking into a 2s shatter freeze.

### 6.2 The 4 Defense Layers (The Puzzle Matchup)
| Defense Layer | Strong Counter (Deals ×1.5) | Weak Against (Deals ×0.75) | Visual Cue |
| :--- | :--- | :--- | :--- |
| **Flesh** | **Plasma** | Nanites | Raw exposed muscle/tentacles |
| **Plating** | **Radiation** | Gravity | Thick metallic carapace |
| **Barrier** | **Nanites** | Plasma | Glowing translucent energy bubble |
| **Swarm** | **Gravity** | Radiation | Swarming cloud of micro-parasites |

### 6.3 The 3 Rotating Boss Strains & Multi-Phase Layer Breaks
Each daily boss features 3 distinct phases. Breaking a layer causes a massive screen-shattering effect and transitions the boss into a new attack behavior:
1. **The Sentinel (Armored Walker):**
   - *Phase 1:* Heavy **Plating** (Needs Radiation) $\rightarrow$ Slow stomps, shockwaves.
   - *Phase 2:* Overcharged **Barrier** (Needs Nanites) $\rightarrow$ Fires rotating laser beams.
   - *Phase 3:* Exposed **Flesh** (Needs Plasma) $\rightarrow$ Enraged high-speed charge.
2. **The Hive Mother (Deep Breeder):**
   - *Phase 1:* Encircling **Swarm** (Needs Gravity) $\rightarrow$ Screen-filling swarms.
   - *Phase 2:* Vulnerable **Flesh** (Needs Plasma) $\rightarrow$ Acid spit mortars.
   - *Phase 3:* Emergency **Barrier** (Needs Nanites) $\rightarrow$ Stationary bullet ring pulse.
3. **The Prism Core (Abyssal Turret):**
   - *Phase 1:* Prismatic **Barrier** (Needs Nanites) $\rightarrow$ Concentric bullet hell rings.
   - *Phase 2:* Reinforced **Plating** (Needs Radiation) $\rightarrow$ Bouncing wall-lasers.
   - *Phase 3:* Core **Flesh** (Needs Plasma) $\rightarrow$ Meltdown suction vortex.

---

## 7. Art Direction & Visual Integrity: The Seafoam Diver

### 7.1 Hero Identity (Strict Guardrail)
* The player character is **strictly the Seafoam / Mint Containment Suit Diver** (`hero/hero_s0_*`).
* The Octopus is retired from the player role; it is not the protagonist.

### 7.2 Eliminating the "Floating Dots"
* **The Flaw:** Fallback code rendered 2.5px floating colored dots (`DOT_COLOUR`) hovering awkwardly around the hero.
* **The Replacement:**
  1. **Visceral Suit Evolution Stages:** As augments are acquired, the diver's suit upgrades visibly:
     - Stage 1: Pristine Seafoam Suit (`hero_s0_*`).
     - Stage 2: Biomechanical breaches with glowing energy conduits along the limbs.
     - Stage 3: Full abyssal mutation with glowing visor cracks and specialized backpack tanks.
  2. **Held Weapon Upgrades:** Replacing the generic circle with the rendered `hero_weapon_dartgun.png`, muzzle discharge sparks (`hero_muzzle_spark.png`), and recoil animation.
  3. **Projectile Sprites**: Connected `shot_player.png` (mint kinetic dart) and `shot_enemy.png` (acid glob) into `draw.js`.

### 7.3 Encounter Pacing & Arena Geometry
* **Eliminate the "Empty Football Field":**
  - Viewport: Centered **360×640 arcade frame** (centered with deep-sea station bezels on desktop, implemented in `index.html`).
  - Open Floor 1 immediately with a **burst pack of 4–5 swarmers** rushing from bulkheads. Zero empty wandering.

---

## 8. Current Implementation Status & Code Baseline

Gemini completed Phase 1 visual scaling, ground shadows, and asset wire-up without breaking any balance or unit tests:

| File | Status | Notes |
|---|---|---|
| `daily-lab/index.html` | ✅ Fixed | Centered arcade cabinet container (`max-width: 440px; aspect-ratio: 9/16; border: 2px solid #232055`). No black pillars. |
| `daily-lab/src/main.js` | ✅ Fixed | Resize handler uses `cv.getBoundingClientRect()` with fallback for headless test mocks. Re-anchored mute button. |
| `daily-lab/src/input.js` | ✅ Fixed | Touch coordinates relative to `el.getBoundingClientRect()`. |
| `daily-lab/src/render/draw.js` | ✅ Fixed | Added ground shadow ovals (`PALETTE.world.abyss`, 35% opacity) under all living entities. Connected `shot_player.png` and `shot_enemy.png`. |
| `daily-lab/src/render/hero.js` | ✅ Fixed | Reverted default skin to `skin = "diver"` (`hero/hero_s0_*`). Seafoam diver is active. |
| `daily-lab/src/ui/lab.js` | ✅ Polished | Streamlined stage to 110px and added `@keyframes dl-lock` card pop animation. Ready for 3-card slot draft overhaul. |

**Current Verification Baseline (Passes 100%)**:
- `node --test`: **371 tests pass, 0 fail**.
- `node tools/verify_build.mjs`: **10/10 Tier 3+ simulation runs pass, 5,680 kills**.
- `python3 tools/verify_art_guardrails.py`: **106/106 production assets audited, 100% clean**.
- Zero git operations executed.

---

## 9. Claude's Step-by-Step Implementation Roadmap

When Claude / Codex resumes implementation, execute in this exact sequence:

1. **Task 1: Shooting System Rework (`src/world.js`)** (superseded by docs/2026-10-27-daily-lab-playtest-fixes-design.md §3):
   - Replace auto-targeting in `fireAtTarget` with **Paradigm 2 (Forward-Facing Directional Lock + Smart Cone ±25°)**.
   - When firing, darts travel along `world.moveFacing` (or mouse aim vector) with subtle front-arc magnetism toward enemies within 25°.
   - Maintain headless test compatibility in `tests/world.test.js`.
2. **Task 2: Kill the Floating Dots (`src/render/hero.js`)**:
   - Remove `DOT_COLOUR` fallback circle rendering (`ctx.arc(p.x + DOT_AT[slot][0], ...)`).
   - Wire suit evolution stages (`stage1_*`, `stage2_*`, `stage3_*`) based on augment count.
3. **Task 3: Opening 3-Card Slot-Reel Draft (`src/ui/lab.js`)**:
   - Replace the 12-card math store with the 3-card rolling reel.
   - Wire rising pitch ticks (`audio.playReelTick`), sequential lock chimes (`audio.playReelLock`), and instant 1-tap start.
4. **Task 4: Encounter Density & Burst Spawning (`src/waves.js`, `src/world.js`)**:
   - Open Floor 1 with an immediate burst pack of 4–5 swarmers.
   - Align enemy hurtboxes/pushboxes to Section 4.1.
5. **Task 5: Daily Autopsy Screen (`src/ui/result.js`)**:
   - On death, display the daily boss strain, the intended elemental counter, and what the player drafted.

---

## 10. Technical Guardrails & Test Harness

```bash
cd "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"

# Run all unit tests:
node --test

# Run full gate (tests + 10-seed simulation benchmark):
node tools/verify_build.mjs

# Audit all 106 production PNGs:
python3 tools/verify_art_guardrails.py
```

*Pinned Constraints:*
- `tests/world.test.js` line 364 pins dash displacement: `w.stats.speed * 3.2 * DT` (`1e-9` tolerance).
- `tests/render.test.js` line 13 asserts zero hex literals in `draw.js` (must use `PALETTE`).
- `tests/balance.test.js` pins clear rates for `saveForBig` and `greedyCheap` between 3% and 30%.
