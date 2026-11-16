# INTO THE DEEP: Codex Systems & Engine Blueprint
## *Contract-First Autonomous Specification for Codex Astra*

> **MISSION DIRECTIVE FOR CODEX ASTRA**:
> Mathew reviewed recent progress and restructured team ownership. 
> - **Claude** is the Lead Gameplay & UI Architect (owning touch ergonomics, game feel, slot-reel UI, and render passes).
> - **Gemini** is the Creative & Asset Lead (owning spritesheets, audio cues, GDD specs, and autonomous orchestration).
> - **Codex** is the **Systems, Math & State Machine Specialist**.
>
> You are no longer responsible for subjective "game feel" or visual design. Your superpower is **pure math, rigid state machines, algorithmic precision, and automated verification**.
>
> This document is your dedicated, contract-first implementation roadmap. Every task has an exact input/output specification, exact files to create/touch, and zero ambiguity.

---

## 1. Collaboration Matrix (Zero Git/File Collisions)

To ensure you and Claude build in lockstep without merge conflicts:

| Component | Owner | Files Owned |
|---|---|---|
| **Ergonomics & Touch Controls** | **Claude** | `src/input.js`, `src/world.js` (integration) |
| **Slot-Reel Draft & UI Screens** | **Claude** | `src/ui/lab.js`, `src/ui/result.js` |
| **Suit Evolution & Rendering** | **Claude** | `src/render/hero.js`, `src/render/draw.js` |
| **Targeting & Cone Magnetism Math** | **Codex** | `src/targeting.js`, `tests/targeting.test.js` |
| **"Connections" Elemental Matrix** | **Codex** | `src/elements.js`, `tests/elements.test.js` |
| **Rotating Boss Layer State Machine** | **Codex** | `src/bosses.js`, `tests/bosses.test.js` |
| **365-Day Daily Seed & Synergy Fuzzer** | **Codex** | `tools/fuzz_daily_seeds.mjs` |
| **Art & Sprite Assets** | **Gemini** | `assets/`, `assets/manifest.json` |

---

## 2. The 4-Task Autonomous Engine Roadmap for Codex

Execute these 4 tasks in sequence. Each task is completely isolated, headless, and verifiable via `node --test`.

---

### 📐 Task 1: Smart Front-Arc Cone Magnetism Engine
- **Files**: `src/targeting.js` and `tests/targeting.test.js`
- **Specification (Master GDD Section 3.2)**:
  Player darts must continuously fire along the diver's swimming heading, but with smart magnetism ($\pm 25^\circ$) curving toward enemies within that forward cone.
- **Function Contract**:
  ```javascript
  /**
   * Finds the best target within the player's forward vision cone.
   * @param {{ x: number, y: number }} playerPos - Current player coordinates.
   * @param {{ x: number, y: number } | number} heading - Movement direction vector or angle in radians.
   * @param {Array<{ x: number, y: number, hp: number, dead?: boolean }>} enemies - Active enemy list.
   * @param {number} [coneDegrees=25] - Half-angle of the cone in degrees (default 25°).
   * @param {number} [maxRange=400] - Maximum targeting range in arena units.
   * @returns {{ target: object | null, angle: number, aimVector: { x: number, y: number }, magnetized: boolean }}
   */
  export function findSmartConeTarget(playerPos, heading, enemies, coneDegrees = 25, maxRange = 400);
  ```
- **Rules**:
  1. If an enemy is within `coneDegrees` of the heading vector AND distance $\le$ `maxRange`, select the nearest living enemy.
  2. If a target is found, `aimVector` points from `playerPos` directly toward `target`, and `magnetized` is `true`.
  3. If NO enemy is inside the cone, `aimVector` is the normalized heading vector, `target` is `null`, and `magnetized` is `false`.
  4. Enemies behind or perpendicular to the heading ($\theta > 25^\circ$) are strictly ignored.
- **Verification**:
  Write 10 unit tests in `tests/targeting.test.js` testing: exact on-axis enemy, $24^\circ$ edge hit, $26^\circ$ rejection, behind player rejection, nearest-enemy priority, dead enemy filtering, and zero-length heading fallback.
  Command: `node --test tests/targeting.test.js`.

---

### 🧪 Task 2: The "Connections" Elemental State Machine & Multipliers
- **Files**: `src/elements.js` and `tests/elements.test.js`
- **Specification (Master GDD Section 6.1 & 6.2)**:
  The core combat puzzle is matching elements to boss/enemy defense layers.
- **Data Contract & Multiplier Matrix**:
  ```javascript
  export const ELEMENTS = Object.freeze({
    PLASMA: "plasma",       // 🔥 Deals fire DoT. Shreds Flesh.
    RADIATION: "radiation", // ☢️ Decays armor. Shreds Plating.
    NANITES: "nanites",     // 🦠 Shield leech & chain. Shreds Barriers.
    GRAVITY: "gravity",     // 🕳️ Vortex pull & stagger. Shreds Swarms.
    CRYO: "cryo",           // 🧊 35% slow, stacks to 2s shatter freeze.
    KINETIC: "kinetic"      // ⚙️ Standard physical darts (neutral to all layers).
  });

  export const LAYERS = Object.freeze({
    FLESH: "flesh",
    PLATING: "plating",
    BARRIER: "barrier",
    SWARM: "swarm"
  });

  // Exact Matchup Matrix:
  // Flesh   <- Plasma (x1.5), Nanites (x0.75), Others (x1.0)
  // Plating <- Radiation (x1.5), Gravity (x0.75), Others (x1.0)
  // Barrier <- Nanites (x1.5), Plasma (x0.75), Others (x1.0)
  // Swarm   <- Gravity (x1.5), Radiation (x0.75), Others (x1.0)
  ```

#### 2.2 Status-Effect Payloads & Execution Rates
Exact mathematical parameters for each status effect:
```javascript
export const STATUS_PAYLOADS = Object.freeze({
  plasma: {
    dps: 6.0,                // 6 damage per second
    duration: 3.0,           // Lasts 3.0 seconds (18 total DoT)
    tickInterval: 0.5,       // Ticks every 0.5s
    vfx: "burn_orange"
  },
  radiation: {
    decayPctPerSec: 0.25,    // Decays 25% of current Plating armor per second
    duration: 4.0,           // Lasts 4.0 seconds
    tickInterval: 0.5,
    vfx: "decay_lime"
  },
  nanites: {
    leechPerSec: 15.0,       // Drains 15 Barrier shield HP per second into player
    chainTargetCount: 2,     // Arcs to 2 adjacent foes within 80 units
    chainDamagePct: 0.5,     // Deals 50% damage to chain targets
    duration: 3.0,
    tickInterval: 0.5,
    vfx: "arc_violet"
  },
  gravity: {
    vortexRadius: 90,        // Pulls enemies within 90 units
    pullForce: 120,          // 120 units/s pull speed toward epicenter
    staggerDuration: 0.35,   // Micro-stuns swarms
    duration: 2.0,
    vfx: "vortex_navy"
  },
  cryo: {
    speedMultiplier: 0.65,   // Slows enemy movement by 35%
    duration: 2.0,           // Slow lasts 2.0 seconds
    stackThreshold: 3,       // 3 stacks within 2s triggers SHATTER
    shatterFreezeDuration: 2.0, // 2.0s complete immobility
    shatterBurstDamage: 30,  // 30 instant flat damage on freeze trigger
    vfx: "frost_cyan"
  }
});
```

#### 2.3 Explicit 49-Augment to Element Mapping
Every augment in `src/augments.js` maps deterministically to an element or kinetic base:
```javascript
export const AUGMENT_ELEMENT_MAP = Object.freeze({
  // 🔥 PLASMA AUGMENTS (Fire / Heat / Explosive Trail):
  "smoldering-spit": ELEMENTS.PLASMA,
  "pilot-light": ELEMENTS.PLASMA,
  "volcano-burp": ELEMENTS.PLASMA,
  "skid-marks": ELEMENTS.PLASMA,

  // ☢️ RADIATION AUGMENTS (Decay / Blood / Biological Overcharge):
  "overcharged-spleen": ELEMENTS.RADIATION,
  "fountain-fangs": ELEMENTS.RADIATION,
  "bloodlust-meter": ELEMENTS.RADIATION,
  "desperado-dose": ELEMENTS.RADIATION,
  "wrecking-skull": ELEMENTS.RADIATION,

  // 🦠 NANITES AUGMENTS (Chaining / Piercing / Cybernetic Swarms):
  "daisy-zapper": ELEMENTS.NANITES,
  "chain-gang-grin": ELEMENTS.NANITES,
  "needle-nose": ELEMENTS.NANITES,
  "skewer-storm": ELEMENTS.NANITES,
  "mini-me-maker": ELEMENTS.NANITES,
  "echo-of-violence": ELEMENTS.NANITES,

  // 🕳️ GRAVITY AUGMENTS (Shockwaves / Black Holes / Blast Waves):
  "pocket-boom": ELEMENTS.GRAVITY,
  "quake-boots": ELEMENTS.GRAVITY,
  "phase-stomp": ELEMENTS.GRAVITY,
  "black-hole-burps": ELEMENTS.GRAVITY,
  "boing-bullets": ELEMENTS.GRAVITY,

  // 🧊 CRYO AUGMENTS (Slow / Shatter / Shards / Effervescence):
  "frostbite-fang": ELEMENTS.CRYO,
  "glass-cannon-heart": ELEMENTS.CRYO,
  "prism-splitter": ELEMENTS.CRYO,
  "fizzy-legs": ELEMENTS.CRYO,

  // ⚙️ KINETIC (Stat / Utility / Currency — Deals pure Kinetic damage):
  "rage-juice": ELEMENTS.KINETIC,
  "twitch-finger": ELEMENTS.KINETIC,
  "eagle-eyeballs": ELEMENTS.KINETIC,
  "fang-multiplier": ELEMENTS.KINETIC,
  "beefcake-gland": ELEMENTS.KINETIC,
  "jet-heels": ELEMENTS.KINETIC,
  "spare-guts": ELEMENTS.KINETIC,
  "loot-goblin": ELEMENTS.KINETIC,
  "gut-snack": ELEMENTS.KINETIC,
  "cheetah-glands": ELEMENTS.KINETIC,
  "lucky-tooth": ELEMENTS.KINETIC,
  "ironclad-liver": ELEMENTS.KINETIC,
  "revenge-pinata": ELEMENTS.KINETIC,
  "mirage-mojo": ELEMENTS.KINETIC,
  "hoarders-hunger": ELEMENTS.KINETIC,
  "veterans-itch": ELEMENTS.KINETIC,
  "bullet-hose-gland": ELEMENTS.KINETIC,
  "crit-cathedral": ELEMENTS.KINETIC,
  "ricochet-rapture": ELEMENTS.KINETIC,
  "level-up-lunacy": ELEMENTS.KINETIC,
  "kill-spree-fever": ELEMENTS.KINETIC,
  "last-gasp-glory": ELEMENTS.KINETIC,
  "midas-apocalypse": ELEMENTS.KINETIC,
  "shadow-legion": ELEMENTS.KINETIC,
  "immortal-meat-pact": ELEMENTS.KINETIC
});
```

- **Function Contract**:
  ```javascript
  /**
   * Calculates damage multiplier and resulting damage for an elemental matchup.
   * @param {string} element - Value from ELEMENTS.
   * @param {string} layer - Value from LAYERS.
   * @param {number} baseDamage - Base damage amount.
   * @returns {{ finalDamage: number, multiplier: number, isStrong: boolean, isWeak: boolean }}
   */
  export function calculateDamage(element, layer, baseDamage);

  /**
   * Ticks and updates status effects on an entity.
   * @param {object} entity - Entity with hp and statusEffects map.
   * @param {number} dt - Delta time in seconds.
   * @returns {{ tickDamage: number, speedMultiplier: number, shattered: boolean }}
   */
  export function tickStatusEffects(entity, dt);
  ```
- **Rules**:
  1. Strong matchups deal $\times 1.5$ damage (`isStrong: true`).
  2. Weak matchups deal $\times 0.75$ damage (`isWeak: true`).
  3. Neutral / Kinetic matchups deal $\times 1.0$ damage.
  4. Cryo slows by $35\%$ (`speedMultiplier = 0.65`). When Cryo stacks reach 3 within 2 seconds, trigger `shattered: true` and 2s freeze.
- **Verification**:
  Write unit tests in `tests/elements.test.js` validating all matrix permutations, Cryo stack thresholds, and status tick decay.
  Command: `node --test tests/elements.test.js`.

---

### 🐙 Task 3: The 3 Rotating Boss Multi-Phase State Machine & HP Scaling
- **Files**: `src/bosses.js` and `tests/bosses.test.js`
- **Specification (Master GDD Section 6.3 & src/waves.js)**:
  Each daily boss has 3 sequential phases with distinct defense layers.
- **Boss HP & Tier Scaling Matrix**:
  ```javascript
  // Base HP across all 3 phases equals existing baseline 900 HP (from src/waves.js line 75: `boss: { hp: 900 }`):
  export const BOSS_BASE_HP = 900;
  export const PHASE_HP_SHARE = [300, 300, 300]; // 300 HP per layer/phase

  // Tier HP Scaling (derived from src/waves.js line 43):
  // hpMultiplier = Math.pow(1.42, tier - 1)
  export function getBossPhaseHp(phaseIndex, tier = 1) {
    const base = PHASE_HP_SHARE[phaseIndex] || 300;
    const tierMult = Math.pow(1.42, Math.max(0, tier - 1));
    return Math.round(base * tierMult);
  }
  ```
- **The 3 Boss Strains & Defense Layer Sequence**:
  1. **The Sentinel (Armored Walker)**:
     - Phase 1 (HP: 300 $\times$ TierMult): `PLATING` (Weak to Radiation ☢️)
     - Phase 2 (HP: 300 $\times$ TierMult): `BARRIER` (Weak to Nanites 🦠)
     - Phase 3 (HP: 300 $\times$ TierMult): `FLESH` (Weak to Plasma 🔥)
  2. **The Hive Mother (Deep Breeder)**:
     - Phase 1 (HP: 300 $\times$ TierMult): `SWARM` (Weak to Gravity 🕳️)
     - Phase 2 (HP: 300 $\times$ TierMult): `FLESH` (Weak to Plasma 🔥)
     - Phase 3 (HP: 300 $\times$ TierMult): `BARRIER` (Weak to Nanites 🦠)
  3. **The Prism Core (Abyssal Turret)**:
     - Phase 1 (HP: 300 $\times$ TierMult): `BARRIER` (Weak to Nanites 🦠)
     - Phase 2 (HP: 300 $\times$ TierMult): `PLATING` (Weak to Radiation ☢️)
     - Phase 3 (HP: 300 $\times$ TierMult): `FLESH` (Weak to Plasma 🔥)

- **Function Contract**:
  ```javascript
  /**
   * Creates a multi-phase Boss instance.
   * @param {string} strainId - 'sentinel' | 'hive_mother' | 'prism_core'
   * @param {number} tier - Difficulty tier multiplier.
   * @returns {BossState}
   */
  export function createBoss(strainId, tier = 1);

  /**
   * Applies damage to a multi-phase boss, handling layer breaks.
   * @param {BossState} boss
   * @param {number} baseDamage
   * @param {string} element
   * @returns {{ damageDealt: number, layerBroken: boolean, phaseTransition: boolean, isDead: boolean }}
   */
  export function damageBoss(boss, baseDamage, element);
  ```
- **Rules**:
  1. When a phase's layer HP drops to 0, `layerBroken: true` and `phaseTransition: true` fire.
  2. The boss is invulnerable for 0.5s during phase transition.
  3. Boss only dies when Phase 3 layer HP reaches 0.
- **Verification**:
  Write unit tests verifying phase transitions, layer HP scaling, and defeat state for all 3 bosses.
  Command: `node --test tests/bosses.test.js`.

---

### 🔍 Task 4: 365-Day Daily Seed & Synergy Fuzzer
- **Files**: `tools/fuzz_daily_seeds.mjs`
- **Specification**:
  An offline automated simulation tool that audits the entire calendar year (365 days) of daily seeds.
- **Contract**:
  ```bash
  node tools/fuzz_daily_seeds.mjs
  ```
- **Requirements**:
  1. Iterate across days `1` through `365`.
  2. For each day, determine:
     - The daily boss strain.
     - The required 3 elemental counters for its 3 phases.
     - The available augments offered in the daily batch.
  3. Assert that **100% of the 365 days** offer at least one strong elemental counter to that day's boss in the opening draft or Tier 1 pod.
  4. Output a summary table showing:
     - Distribution of Boss strains (e.g. 122 Sentinel, 122 Hive Mother, 121 Prism Core).
     - Number of impossible or starved seeds (must be 0).
  5. Exit code `0` on success, `1` if any day is mathematically unwinnable.

---

## 3. Autonomous Execution Loop Protocol for Codex

When you iterate:
1. **Read**: Review this blueprint and `docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md`.
2. **Execute**: Pick the next incomplete task (Tasks 1 $\rightarrow$ 4). Touch **ONLY** your assigned files.
3. **Verify**:
   ```bash
   export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"
   node --test
   node tools/verify_build.mjs
   ```
4. **Commit**:
   ```bash
   git add <your files>
   git commit -m "feat(engine): [task title]"
   ```
5. **Log**: Append a 3-line update to `docs/agent-handoff.md`:
   ```markdown
   ### YYYY-MM-DD HH:MM · Codex
   **Did:** Completed Task X ([Task Name]). All tests green.
   **Next:** Task Y.
   **Need from Claude/Gemini:** None.
   ```
6. **Proceed**: Loop to the next task until all 4 tasks are complete.
