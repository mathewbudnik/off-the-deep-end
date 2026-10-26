# Daily Lab Art: Code Side Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Daily Lab look and feel like the approved art spec before any art arrives, and play Gemini's sprites as soon as they land. That covers:
- the new palette on the stand-in shapes;
- a sprite loader that treats every asset as optional;
- the mutating hero built from layers;
- mutant animation states;
- hit feedback;
- the living flooded-station room;
- pods that crash in through the wall;
- glowing terminal screens;
- a local dev kit for previewing builds.

**Architecture:**
- **New render modules** in `src/render/`: `palette`, `assets`, `anim`, `hero`, `fx`.
  - The logic that decides things is pure and tested in Node: which frame, which layers, which slot, stage selection, manifest parsing.
  - The code that draws is browser-only, and always falls back to shapes when an asset is missing.
- **Simulation changes stay small** and deterministic:
  - a flinch stop plus knockback when an enemy is shot;
  - kill and dash events for the renderer;
  - the pod's flying-in state.
  The balance tests catch any drift those cause.

**Tech Stack:**
- Plain JS ES modules, Canvas 2D and DOM overlays.
- Node 24 `node --test`, run from `daily-lab/` with no folder argument.
- No dependencies.

**Spec:** `docs/art-spec.md` (approved by Mathew on 2026-10-25). Design background is in `docs/2026-10-25-daily-lab-v2-design.md`.

## Global Constraints

- **Palette**, exact hex values from art-spec §2:

  | Role | Colours |
  |---|---|
  | Hero | `#7CF5D0` / `#3FC9A4` / `#D9FFF3` |
  | Visor | `#120E2A`, glint `#E8FFFA` |
  | Tank | `#B9A4FF` / `#8B76D9` |
  | World | `#0B0A1F` `#15133A` `#232055` `#2F2B6B` `#3A4C8F` |
  | Mutants | `#6F5A86` `#4D3F63` `#5E6B8A` `#CDBFAE` `#B08F8A` `#9C93B5` |
  | Hope | peach `#FFB59A`, pink `#FF9EC7`, soft orange `#FFB36B` |
  | Danger | `#F4E04D` |
  | Siren | `#FF4058`, low alpha |
  | Terminal | text `#C9B8FF`, panel `#0E0C26` |

- **Colour rules:**
  - Mint belongs to the hero only.
  - Warm pastels mark hope only, never a mutant.
  - Danger yellow appears only on wind-ups and enemy shots.
- **Art scale.** 2 art px per world unit; the arena is 360 × 640 units. Sprites draw with `imageSmoothingEnabled = false`. Mirroring for facing left flips the whole composite.
- **Hero layers.** Slots are `helmet`, `armL`, `armR`, `back`, `legs`, `aura`, drawn in the order back → base suit → legs → armL → aura → armR → helmet → code effects. Up to 2 pieces per slot are visible, picked by rarity, then level, then most recent.
- **Mutation stage** by number of distinct augments held: 0-2 → 0, 3-4 → 1, 5-7 → 2, 8+ → 3. A stage includes all earlier stages' layers.
- **Asset files** go in `daily-lab/assets/` and are described by `assets/manifest.json`. Naming follows art-spec §9.
  - Hero sheets have `slots` per frame, or a `hero_<anim>_slots.png` marker sheet with key colours: helmet `#FF0000`, armL `#00FF00`, armR `#0000FF`, back `#FFFF00`, legs `#00FFFF`, aura `#FF00FF`.
- **Every asset is optional.** A missing manifest, file or entry never throws. It falls back to the shape drawing.
- **Determinism.** No `Math.random` or `Date` in simulation code (`src/*.js`, outside `render/` and `ui/`). Cosmetic randomness in `render/` uses a seeded `mulberry`.
- **Ownership.** Claude writes only `daily-lab/src`, `daily-lab/tests` and `daily-lab/index.html`; `daily-lab/assets/` belongs to Gemini.
- **Phone fit.** Works at 375 px portrait with no horizontal scroll.
- **Subagents.** They run on haiku or sonnet only, and never dispatch subagents.

## Review Focus

1. **A half-delivered asset batch.** A manifest that lists a missing PNG, a malformed manifest, or no manifest at all must still play, with shapes drawn in the new palette. Tested in Task 2.
2. **A huge build** (20+ augments in endless). The hero shows at most 2 pieces per slot and never throws on an augment with no slot entry. Tested in Task 3.
3. **Flinch and knockback changing balance or determinism.** The same run twice stays identical, and the balance tests still pass, retuned with numbers only if needed. Tested in Task 5.
4. **The pod's crash-in timing.** The 6 s buy window starts when the pod lands. A pod that is still flying can't be opened or bought from, and a tier ending mid-flight leaves nothing behind. Tested in Task 8.
5. **Effect performance on a phone.** Particle counts are capped, so a 20-enemy chain-explosion frame stays bounded. Tested in Task 6.

---

## File Structure

```
src/render/palette.js   CREATE  PALETTE constants (art-spec §2)
src/render/assets.js    CREATE  manifest parse, slot-marker parse, loader (browser), getSheet, drawSprite with fallback
src/render/anim.js      CREATE  frameAt, heroAnim, enemyAnim (pure)
src/render/hero.js      CREATE  AUGMENT_SLOTS (49), mutationStage, heroLayers (pure), drawHero (browser)
src/render/fx.js        CREATE  living-lab effects: floor/walls, siren, caustics, ripples, bubbles, debris, leaks, sparks, stains, death bursts
src/render/draw.js      MODIFY  uses the above; palette; pod crash-in drawing; white hit flash; screen shake
src/waves.js            MODIFY  ENEMY_TYPES colours → mutant palette
src/combat.js           MODIFY  flinch/knockback on shot hits; kill events
src/world.js            MODIFY  dash/kill events; flinch stop in movement; player move state for animation
src/pods.js             MODIFY  pod flying-in state (arriveT, breach side)
src/main.js             MODIFY  load assets, kill freeze, fx drain, dev kit wiring
src/ui/lab.js           MODIFY  terminal styling (CSS), augment icon images with emoji fallback
src/ui/*.js             MODIFY  terminal class usage where needed
src/dev.js              CREATE  ?dev kit (localhost only)
tests/render.test.js    CREATE  palette, assets, anim, hero tests
tests/fx.test.js        CREATE  fx caps and lifecycles
```

## Shared interfaces (fixed names)

```
// palette.js
PALETTE = { hero: {main, shade, hi, visor, glint, tank, tankShade}, world: {abyss, deep, plate, edge, sheen},
            mutant: [6 hexes], hope: {peach, pink, orange}, danger, siren, term: {text, panel} }

// assets.js
parseManifest(json) -> Map<name, Sheet>    // name = file path without "assets/" and ".png", e.g. "hero/hero_s0_walk"
  Sheet = { file, frameW, frameH, frames, fps, loop, anchor:[x,y], slots?: [{slot:[x,y]}...] }
slotsFromMarkers(rgba: Uint8ClampedArray, width, frameW, frameH, frames) -> [{helmet:[x,y], ...}]  // per frame, missing slot omitted
loadAssets(base = "assets/") -> Promise<void>   // browser; never rejects
getSheet(name) -> Sheet & { img } | null
drawSprite(ctx, name, frame, x, y, { flip, scale, alpha }) -> boolean   // false = not drawn (caller falls back)

// anim.js
frameAt(sheet, t) -> integer          // t = seconds into the animation; loop or clamp to last frame
heroAnim(world) -> { name: "idle"|"walk"|"dash"|"hit"|"death", t }
enemyAnim(e, world) -> { name: "idle"|"move"|"windup"|"lunge"|"recover"|"flinch", t }

// hero.js
AUGMENT_SLOTS = { "<augment-id>": "<slot>" x 49 }        // from art-spec §4.3
SLOT_ORDER = ["back","base","legs","armL","aura","armR","helmet"]
mutationStage(distinctCount) -> 0..3
heroLayers(owned: Map<id, level>) -> [{ kind:"base"|"stage"|"piece", name, slot, level }]   // in draw order
drawHero(ctx, world, view?) -> void   // browser; falls back to the mint circle

// world / combat additions
world.events.kills = [{ x, y, type, elite: boolean }]     // drained by main.js each frame (trimmed like damage)
world.events.dash  = [{ x, y, dx, dy }]
enemy.stunT (seconds, movement frozen), knockback applied once per shot hit
world.player.moving (boolean), world.player.hurtT (seconds since last hp loss, Infinity if none)
world.pod = { ..., state: "flying"|"landed", arriveT, from:{x,y}, side:"top"|"left"|"right" }
```

---

### Task 1: Palette and recoloured stand-ins

**Files:**
- Create: `src/render/palette.js`
- Modify: `src/waves.js` (enemy colours), `src/render/draw.js`, `src/ui/lab.js` (CSS colours), `src/ui/pod.js`, `src/render/numbers.js` (only if it hard-codes player-warm colours that now clash)
- Test: `tests/render.test.js`, `tests/waves.test.js`

**Interfaces:**
- Produces: `PALETTE`, used by every later task.

**Colour assignments:**

| What | Colour |
|---|---|
| Background | arena `PALETTE.world.deep`, outside `abyss` |
| Player circle | hero main, with a hero-hi outline |
| Player shots | hero hi |
| Enemies (`ENEMY_TYPES[*].colour`) | swarmer `#6F5A86`, runner `#5E6B8A`, lunger `#9C93B5`, marked `#B08F8A`, boss `#4D3F63` |
| Lunger wind-up ring and enemy shots | danger |
| Pod, zone ring, canisters, VIP drone, gold UI accents (`GOLD`) | hope peach / orange / pink |
| Terminal screens (lab, shop, reward, final, pod bar, result) | panel `PALETTE.term.panel`, text `term.text`, prices peach |
| Damage numbers | keep their current colours |

- [ ] **Step 1:** Replace the waves test "enemy colours are cool (hue between green and cyan)" with these tests:
  - `"enemy colours are the mutant palette"`: every enemy colour is in `PALETTE.mutant`.
  - `"no enemy is mint or warm"`: its hue is outside 140-175° (mint) and outside 0-45° with saturation above 0.5 (warm).
- [ ] **Step 2:** In `tests/render.test.js`:
  - `"PALETTE has the art-spec hexes"`: spot-check hero main `#7CF5D0`, danger `#F4E04D`, term panel `#0E0C26`, and 6 mutant colours.
  - `"draw.js uses no hard-coded warm player colour"`: read the source of draw.js and assert it no longer contains `#ff8a3d` or `#ffd84a`.
- [ ] **Step 3:** Run `node --test tests/render.test.js tests/waves.test.js`. Expected: FAIL.
- [ ] **Step 4:** Implement. Keep every drawing call's shape; only colours change.
- [ ] **Step 5:** Run `node --test`. Expected: all pass.
- [ ] **Step 6:** Commit: `feat(art): art-spec palette on all stand-in shapes`.

### Task 2: Asset loader, manifest and slot markers

**Files:**
- Create: `src/render/assets.js`, `src/render/anim.js` (`frameAt` only in this task)
- Modify: `src/main.js` (call `loadAssets()` at start; never await before the first frame)
- Test: `tests/render.test.js`

**Interfaces:**
- Produces: `parseManifest`, `slotsFromMarkers`, `loadAssets`, `getSheet`, `drawSprite`, `frameAt`.

**Rules:**
- `parseManifest` accepts the art-spec §9 shape: an array of entries, or `{ sheets: [...] }`. It drops entries missing `file`, `frameW`, `frameH` or `frames`, and never throws on garbage input (returns an empty Map).
- `loadAssets` fetches `assets/manifest.json`, then loads each image. A failed image is left out of the registry.
  - For each hero sheet without `slots`, it tries `<file>_slots.png` in place of `.png` and parses it with `slotsFromMarkers` through an offscreen canvas.
  - It resolves even when everything fails.
- `drawSprite` returns `false` when the sheet isn't loaded, so the caller draws its fallback shape.
  - It draws frame `frame % frames` at `(x - anchor[0]/2, y - anchor[1]/2)` in world units, because 2 art px = 1 unit (scale 0.5 × `opts.scale`).
  - `flip` mirrors around x.
- `frameAt(sheet, t)` is `floor(t * fps)`, which loops when `loop` is true and clamps to the last frame otherwise.

- [ ] **Step 1:** Tests in `tests/render.test.js`:
  - `"parseManifest keeps valid entries and drops broken ones"`
  - `"parseManifest survives null, a string and an empty object"`
  - `"slotsFromMarkers finds each key-colour pixel per frame"`: build an RGBA buffer for 2 frames of 8×8 with a red pixel at (3,1) in frame 0 and a blue pixel at (12,5) in frame 1 → `[{helmet:[3,1]}, {armR:[4,5]}]`
  - `"frameAt loops and clamps"`: fps 10, 4 frames, loop → t 0.45 gives 0 (because 4 % 4); no loop → 3.
  - `"getSheet is null before loading and drawSprite returns false"`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. `loadAssets` and the offscreen-canvas code must not run at import time; the DOM-free import test must still pass.
- [ ] **Step 4:** Run `node --test`. Expected: pass.
- [ ] **Step 5:** Commit: `feat(art): optional sprite loader with manifest and slot markers`.

### Task 3: The mutating hero

**Files:**
- Create: `src/render/hero.js`
- Modify: `src/render/anim.js` (`heroAnim`), `src/world.js` (`player.moving`, `player.hurtT`), `src/render/draw.js` (use `drawHero`)
- Test: `tests/render.test.js`, `tests/world.test.js`

**Interfaces:**
- Consumes: `getSheet`, `drawSprite`, `frameAt` (Task 2); `PALETTE` (Task 1).
- Produces: `AUGMENT_SLOTS`, `SLOT_ORDER`, `mutationStage`, `heroLayers`, `heroAnim`, `drawHero`.

**Rules:**
- `AUGMENT_SLOTS` maps all 49 augment ids to the slots in art-spec §4.3.
- `heroLayers(owned)`:
  - The base suit is `hero/hero_s0_<anim>`.
  - Stage layers are `hero/stage<N>_<slot>` for N = 1 up to the current stage, and only for slots that have such a file in the manifest. Without assets, still return the stage entries; drawing skips missing ones.
  - Then up to 2 pieces per slot, `hero/piece_<id>`, chosen by rarity (mythic > prismatic > rare > common), then level, then insertion order with the latest first.
  - The result is sorted by `SLOT_ORDER`.
  - An id with no slot entry is ignored.
- `heroAnim(world)`, in priority order:
  - `death` when `player.hp <= 0`;
  - `hit` when `player.hurtT < 0.2`;
  - `dash` while `world.dashLeft > 0`;
  - `walk` when `player.moving`;
  - otherwise `idle`.
  - `t` is the time spent in that state; track `world.player.animStart`/`animName` in the render layer, not the sim.
- `drawHero`:
  - Faces left when `world.facing[0] < 0` (flips the whole composite).
  - Pieces draw at their slot point for the current frame, with level scale L1 1, L2 1.15, L3 1.3 and a brightness bump for L2 and L3 (lighter composite overlay).
  - Fallback is the Task-1 mint circle plus a small coloured dot per occupied slot, so builds are visible even without art.

- [ ] **Step 1:** Tests:
  - `"AUGMENT_SLOTS covers every augment"`: same id set as `AUGMENTS`, and every value is in the 6 slots.
  - `"mutationStage thresholds"`: 0, 2 → 0; 3 → 1; 5 → 2; 8, 30 → 3.
  - `"heroLayers caps at 2 pieces per slot by rarity, level, recency"`: give 4 armR augments of mixed rarity and level; expect the right 2.
  - `"heroLayers ignores unknown ids and orders by SLOT_ORDER"`
  - `"heroAnim priorities"`: death > hit > dash > walk > idle.
  - World test: `"player.moving and player.hurtT track input and damage"`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `node --test`. Expected: pass.
- [ ] **Step 5:** Commit: `feat(art): layered mutating hero with slot caps and animation states`.

### Task 4: Mutant sprites and states

**Files:**
- Modify: `src/render/anim.js` (`enemyAnim`), `src/render/draw.js` (`drawEnemy` uses sheets with fallback)
- Test: `tests/render.test.js`

**Rules:**
- `enemyAnim(e, world)`:
  - `flinch` while `e.stunT > 0`;
  - otherwise the lunger's `e.mode` (`windup`, `lunge`, `recover`);
  - otherwise `move` when it moved this frame (track `e.px`/`e.py` in render), else `idle`.
- Sheet name is `mutants/<type>_<anim>`, flipped when moving left.
- With no art, keep today's shapes in the Task-1 colours. The lunger wind-up ring uses danger yellow.

- [ ] **Step 1:** Test `"enemyAnim picks flinch > lunger mode > move > idle"`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `node --test`. Expected: pass.
- [ ] **Step 5:** Commit: `feat(art): mutant animation states with sprite fallback`.

### Task 5: Hit feedback in the simulation

**Files:**
- Modify: `src/combat.js`, `src/world.js`
- Test: `tests/combat.test.js`, `tests/world.test.js`, `tests/balance.test.js` (bounds unchanged)

**Rules (art-spec §5: "Getting shot ... a split-second stop"):**
- **Shot hits only.** On a hit with source `"hit"`, from player shots via `resolveHit`:
  - set `enemy.stunT = max(enemy.stunT || 0, FLINCH_SECONDS)` with `FLINCH_SECONDS = 0.08`;
  - push the enemy `KNOCKBACK = 4` units along the shot direction, clamped to the arena;
  - bosses get no knockback and half the stun.
- **Stunned enemies** don't move or attack (the lunger's mode timer is paused too) until `stunT` runs out. Decrement it in `moveEnemies`.
- **Kill events.** `onKill` pushes `world.events.kills.push({ x, y, type, elite: type === "boss" })`.
- **Dash events.** `movePlayer` pushes `world.events.dash.push({ x, y, dx, dy })` on each dash.
- **Trimming.** Both event lists are trimmed to 64 like `damage`.
- **Balance.** Run the full suite. If a balance bound breaks, retune only number constants (never these two), as little as possible. Record the round in the BALANCE block in `src/waves.js`.

- [ ] **Step 1:** Tests:
  - `"a shot hit stuns for 0.08 s and knocks back 4 units"`
  - `"a stunned lunger's wind-up timer pauses"`
  - `"bosses get half the stun and no knockback"`
  - `"augment and reaction damage does not stun"`
  - `"kills and dashes push events"`
  - Keep `"the same run twice gives identical results"` green.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement, then run `node --test` and retune only if needed.
- [ ] **Step 4:** Commit: `feat(art): flinch stop and knockback on shot hits; kill and dash events`.

### Task 6: The living flooded station

**Files:**
- Create: `src/render/fx.js`
- Modify: `src/render/draw.js`, `src/main.js` (drain events into fx)
- Test: `tests/fx.test.js`

**Interfaces:**
- `createFx(seed)` returns an fx state.
- `fxEvents(fx, world)` drains `world.events.kills` and `world.events.dash`, plus the damage-event positions for ripples.
- `fxUpdate(fx, dt, world)` and `fxDraw(ctx, fx, world, layer: "floor" | "over")`.

**Effects** (art-spec §6). Each one uses a sprite when it exists and a shape otherwise:

| Effect | Behaviour | Cap / note |
|---|---|---|
| Floor | `world/floor_*` tiles on a seeded layout, else a procedural plate grid in plate/edge colours with a few darker water pools | — |
| Room edge | `world/wall_*` and windows, else a 10-unit border band in abyss with lighter window slots | — |
| Siren | a red cone sweeping from a fixed ceiling point, 1.5 rad/s, `#FF4058` at 0.10 alpha | — |
| Caustics | 3-4 large soft blobs of `sheen` at 0.06 alpha drifting slowly | — |
| Ripples | rings from player steps every 0.22 s while moving, from hits (damage events), and from kills | cap 40 |
| Bubbles | rising from the floor and from the player's tank | cap 60 |
| Debris | 14 seeded pieces drifting slowly; a dash within 40 units or a kill blast within 60 units pushes them away | — |
| Leaks | 2 seeded wall points spraying a short particle jet | cap 30 particles |
| Sparks | from 1 seeded panel every 2-4 s | cap 20 |
| Stains | each kill stamps a muted stain onto an offscreen decal canvas that fades over about 20 s | browser only, no-op in Node |
| Death burst | `world/death_burst` sprite, else 8 murky particles | — |

- All cosmetic randomness comes from `mulberry(seed)`. Use `hash(world.day.seedKey + "|fx")` as the seed.
- `fx` never touches the simulation.

- [ ] **Step 1:** Tests in `tests/fx.test.js` (Node, no canvas: test `fxEvents` and `fxUpdate` only):
  - `"particle pools never exceed their caps under 200 kill events"`
  - `"dash pushes nearby debris away and leaves far debris alone"`
  - `"fx is deterministic for the same seed and events"`
  - `"fx never mutates world fields"`: deep-compare a world snapshot before and after `fxUpdate`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `node --test`. Expected: pass.
- [ ] **Step 5:** Commit: `feat(art): living flooded-station effects layer`.

### Task 7: Game feel (kill freeze, white flash, shake)

**Files:**
- Modify: `src/main.js`, `src/render/draw.js`
- Test: `tests/render.test.js`

**Rules:**
- **Kill freeze** (browser only, never in the harness):
  - when a kill event arrives, skip `game.step` for `0.033` s; `0.08` s if `elite`;
  - freezes don't stack beyond `0.1` s;
  - at most one freeze per 0.12 s window.
  - Implement as a pure helper `freezeAfter(state, events, now) -> state` with `{until, lastAt}`.
- **White flash.** An enemy with `stunT > 0` draws white: the sprite with a `source-atop` white fill, or a white circle as fallback.
- **Screen shake.** Shake only on a kill event of an elite or boss, or when 5+ kills arrive in one frame: a 4-unit amplitude that decays in 0.25 s. Never shake on player damage; keep the existing red flash.
- [ ] **Step 1:** Tests:
  - `"freezeAfter: 0.033 normal, 0.08 elite, capped at 0.1, rate-limited"`
  - `"shake only for elite kills or 5+ kills in a frame"` (pure helper `shakeFor(events)`).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `node --test`. Expected: pass.
- [ ] **Step 5:** Commit: `feat(art): kill freeze, white hit flash and earned screen shake`.

### Task 8: Pods crash in through the wall

**Files:**
- Modify: `src/pods.js`, `src/render/draw.js`, `src/ui/pod.js` (`podBarTarget` requires `state === "landed"`)
- Test: `tests/pods.test.js`, `tests/ui-text.test.js`

**Rules (art-spec §7):**
- `landPod` picks the landing spot exactly as today.
  - The pod then starts in `state: "flying"` at `from`, the nearest arena edge point (top, left or right edge only, never the bottom, which sits under the pod bar), with `side` recorded.
  - It travels to the landing spot over `ARRIVE_SECONDS = 0.5` (ease-out).
  - `life` stays at 6 and only counts down once landed.
- While flying, `open` is false and `buyFromPod` refuses.
- **Drawing:**
  - The breach is a `hope/breach_<side>` 5-frame sprite at `from`, else a jagged dark hole with a cracked rim.
  - A `hope/waterfall` loop pours from the breach while the pod exists, else 3 falling translucent sheen strips.
  - The pod is `hope/pod_fly` while flying, then `pod_idle`, then `pod_open` while you're inside, else today's circle in peach.
  - The shrinking life ring stays.
- A tier ending mid-flight clears everything, as today (`clearField`).
- [ ] **Step 1:** Tests:
  - `"a landed pod starts flying from an edge and lands after 0.5 s"`
  - `"life does not tick while flying"`
  - `"a flying pod cannot open or sell"`
  - `"from-side is never the bottom edge"`
  - `"podBarTarget is null while the pod is flying"`
  - Update existing tests that assumed instant landing (advance 0.5 s first).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement, then run `node --test`.
- [ ] **Step 4:** Commit: `feat(art): pods smash in through the wall with breach and waterfall`.

### Task 9: Glowing station terminals

**Files:**
- Modify: `src/ui/lab.js` (CSS in `ensureStyle`, card icon), `src/ui/shop.js`, `src/ui/reward.js`, `src/ui/final.js`, `src/ui/pod.js`, `src/ui/result.js` (class names only where needed)
- Test: `tests/ui-text.test.js`

**Rules:**
- **The look.** Every overlay screen (`.dl`) looks like a terminal:
  - `PALETTE.term` colours;
  - a 2 px inner bezel (or a `ui/terminal_frame` 9-slice via `border-image` when that asset is loaded: set a CSS variable from `getSheet`);
  - scanlines (a repeating-linear-gradient overlay at 0.08 alpha);
  - a soft text glow (`text-shadow` of term text at 0.6);
  - a 180 ms flicker-on animation when the screen appears.
  - The pod bar and countdown bars share it.
- **Buttons:**
  - a keypad look with term panel, a term-text border and peach prices;
  - pressed state darker;
  - disabled at 0.45 opacity.
  - `ui/button_*` 9-slice is used if loaded.
- **Augment icons.** Use `icons/icon_<id>` as an `<img>` at a whole-number scale (2×, 48 px) with `image-rendering: pixelated` when loaded, else today's emoji.
  - The rarity backing tile is `ui/tile_<tier>`, else a CSS rim in the tier's pastel: common `#C9B8FF`, rare `#FF9EC7`, prismatic `#FFB59A`, mythic `#FFB36B` [C].
- **Readability.** Keep every screen readable at 375 px with no horizontal scroll.
- [ ] **Step 1:** Tests:
  - `"augment icon falls back to emoji when no icon asset"`: a pure helper `iconFor(id) -> {src}|{emoji}`.
  - `"terminal CSS includes scanlines, glow and flicker"`: string checks on the style text.
  - The DOM-free import test still passes.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement, then run `node --test`.
- [ ] **Step 4:** Commit: `feat(art): glowing station terminal screens with icon and frame fallbacks`.

### Task 10: Dev kit (`?dev`, localhost only)

**Files:**
- Create: `src/dev.js`
- Modify: `src/main.js` (enable only when local and `?dev` is set)
- Test: `tests/ui-text.test.js`

**Purpose:** preview the art and builds without spending the daily attempt, like Mathew's Gemini dev kit.

**Rules:**
- **Storage.** `?dev` uses in-memory storage, so it never touches the real attempt. It's only available on localhost, the same as `?sim`.
- **The panel** is a small terminal-styled drawer, toggled with a button in the corner. It offers:
  - an augment picker (all 49, with a level of 0-3 each);
  - quick presets: "Empty", "Stage 1", "Stage 2", "Stage 3", "All mythics L3";
  - start tier (1-8, or endless 9);
  - God Mode (sets `bonusMaxHp`);
  - "Spawn pod" (lands one now);
  - "Start challenge" (a type picker);
  - "Kill all";
  - Play.
  It drives the existing game through `createGame` with a dev key, plus `world` helpers.
- **The pure part** is `devBuild(preset) -> Map<id, level>`, which is tested.
- [ ] **Step 1:** Tests:
  - `"devBuild presets give the right distinct counts for each stage"`: "Stage 1" has 3, "Stage 2" has 5, "Stage 3" has 8.
  - `"All mythics L3"`
  - `"dev.js imports without touching the DOM"`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement, then run `node --test`.
- [ ] **Step 4:** Commit: `feat(dev): local dev kit for previewing builds and art`.

---

## After the tasks

The controller finishes with these steps:
1. The final whole-branch review.
2. A browser check at 375 px:
   - shapes in the new palette with no assets;
   - the dev kit presets for stages 0-3;
   - the pod crash-in;
   - the terminal screens.
3. Committing any Gemini asset drops that arrived.
4. Pushing.
5. Republishing the v2 link.
6. A handoff-log entry.
