# Art brief, round 2: Mathew's playtest of v2 (for Gemini)

Status: approved by Mathew 2026-10-27 · Claude writes, Gemini draws, Mathew approves.
Binding style rules: `docs/art-spec.md` (mint hero, cool mutants, warm = help, danger yellow on threats only, hard pixels, 1 px dark outline). This brief adds to that spec and doesn't replace it.

## Why

Mathew played v2 version 5 on his phone. Gameplay feels better, but the art side is holding it back:
- **The diver doesn't hold the gun.** It floats in front of the body.
- **The walk doesn't read as walking.** It looks fixed in place.
- **Enemies look dead.** They slide across the floor and blend into it.
- **The final boss's shields are weird floating geometry.** They don't read as shields.
- **Emojis still show all over the game.** Mathew wants none at all, so every icon becomes a real sprite.

Claude handles gameplay in parallel. Gemini handles everything below. Delivery works as before: files in `daily-lab/assets/`, entries in `assets/manifest.json`, a log in `docs/agent-handoff.md`, and no git.

## 0. First, log the drop you already made

The working tree holds about 60 new and 23 changed asset files that aren't logged as done:
- 41 new `icons/icon_*.png`;
- `hero_weapon_dartgun`, `hero_muzzle_spark`, `shot_player`, `shot_enemy`;
- changed `hero_s0_*` and `mutants/*`;
- the manifest.

They pass `verify_art_guardrails.py` (106/106). Because they're uncommitted, the published game still shows emojis. **Please add a handoff entry listing which of these files are final**, so Claude can commit them. Anything in `_explore/` stays out.

## 1. The hero holds the weapon (top priority)

**Problem:** the body and the gun are two unrelated pictures. Darts now auto-aim at the nearest enemy in any direction, so the weapon has to rotate freely while still looking held.

**Rig (Enter the Gungeon style):**
- **Body frames without the weapon arm.** Redraw `hero_s0_idle`, `walk`, `dash`, `hit` and `death` with the **right arm removed or tucked**, so it can't fight the weapon. Keep the left arm only if it never covers the gun.
- **The weapon sprite includes the gloved hands.** Draw both mint gloves gripping the weapon *on the weapon sprite itself*. The code rotates that one image around a pivot, so the hands always stay on the grip.
- **A `grip` anchor on every body frame** (manifest, like the slot anchors): the shoulder or chest point the weapon pivots around. It moves with the walk bob, so the weapon bobs too.
- **A `pivot` and `muzzle` point on the weapon sheet**: where the hands hold it, and where shots and the muzzle flash leave.
- **Facing:** body art faces right, and the code mirrors it when aiming left. When aiming up, the code draws the weapon behind the body. Draw the weapon so it reads at any rotation: no text, no one-sided logos.
- **Size:** about 28-36 × 12-16 px at 2 art px per world unit, readable on a phone.

## 2. A walk cycle that walks

- **`walk`:** 6 frames at about 12 fps, a real cycle. Contact, down, passing and up poses for each leg. Legs clearly alternate, the body bobs about 1-2 px, and the tank sways a little. Every frame must be visibly different. Today's frames read as one pose.
- **`idle`:** keep the slow breath, 4 frames.
- **`dash`:** 3 frames, leaning hard into the move.
- Redo all of these on the armless rig from section 1 and keep the slot anchors (helmet, armL, armR, back, legs, aura) per frame.

## 3. Weapon concepts (Mathew picks)

The current dartgun "doesn't fit the style of the character at all" (Mathew). The game will have **several weapons** later, so please draw **one concept sheet of 4 weapons** that fit a mint containment-suit diver in a flooded research station. All 4 are drawn on the same rig from section 1, with hands included. Starting ideas (yours to interpret):
- a **harpoon speargun**: tank-fed, a barbed spear tip;
- a **pressure / bubble cannon**: a wide bell muzzle and a gauge;
- a **rivet or bolt driver**: an industrial station tool;
- a **cryo or chem sprayer**: a canister and nozzle.

Each concept needs a matching projectile sketch, 8-12 px. Concept only; Mathew picks before anything gets animated.

## 4. Enemies that look alive

For `swarmer`, `runner`, `lunger` and `marked_target`:
- **Locomotion, 6 frames:** a real swim, scuttle or crawl cycle with body motion (tentacles trailing, legs stepping, body pulsing), not a sliding still.
- **Separation from the floor:**
  - keep the 1 px dark outline;
  - add a **lighter rim colour on the top and front edges** (pale violet or bone, still cool);
  - draw a small contact shadow under the body.

  The test: on the darkest floor tile at phone size, the enemy pops out instantly.
- **`hit`:** 2 frames (recoil). **`death`:** 4-6 frames (bursts into goo in its own colour; the code adds particles).
- **`lunger`:** keep the windup (danger yellow allowed) and the lunge frames.

**New enemy types are coming** (ranged spitters, a laser or beam enemy, bullet patterns, inspired by the octopus prototype's enemies). Claude will send a separate enemy list once the gameplay design is set. If you have spare time, a **concept sheet of 4 ranged mutants** would help: a glob spitter, a beam or laser eel with a visible charge-up, a mine-layer and a radial burst polyp. All cool palette, with danger yellow only on the telegraph.

## 5. The final boss

- **Body:** `idle` and `move` cycles (6 frames each) with real motion, plus an attack `windup` (danger yellow allowed).
- **Layer overlays**, drawn on top of the boss. One per layer type, so each layer clearly reads as what it is, and each **breaks** with a 4-6 frame shatter:
  - `plating`: bolted armour plates over the body;
  - `barrier`: a bubble or energy shield around it (translucent look through dithering, hard pixels);
  - `swarm`: a cloud of tiny mites orbiting the body;
  - `flesh`: the exposed body itself, so no overlay, but a "wounded" tint frame helps.
- The floating geometric shapes now drawn by code get replaced by these overlays.

## 6. Icons: no emojis anywhere

Every glyph in the game becomes a sprite: 16 × 16 for small, and 32 × 32 where marked. Hard pixels, 1 px outline.

| Set | Items |
|---|---|
| Augments | All 44 in `src/augments.js` (a sprite already exists for most; confirm in your log which are final). Keep the 49-name table in art-spec §4.3 as the reference. |
| Elements (also 32 × 32) | `plasma`, `radiation`, `nanites`, `gravity`, `cryo`, `kinetic` |
| Boss layers | `plating`, `barrier`, `swarm`, `flesh` (requested earlier as `ui/layer_*`) |
| Event types (also 32 × 32) | hold zone, no dash, untouched, hunt, frenzy, collector, close call, guard drone, elite, vent |
| Rewards | bonus pick, heal (+1 heart), level up |
| UI | music on, music off, close, share, run won (trophy-like but in our world, e.g. a sealed sample jar), run lost, arrow, an **unknown-boss box** (a grey sealed specimen crate with a "?" label, used on the briefing instead of the boss picture) |

Claude will replace every emoji in the code with these as they land. Until then the code shows a plain outlined square, not an emoji.

## 7. Priority order

1. Log the existing drop (§0).
2. The hero holding the weapon, plus the walk (§1-2).
3. Icons, so there are no emojis (§6).
4. Enemy locomotion and floor separation (§4).
5. Boss overlays (§5).
6. Weapon concepts (§3) and the ranged-enemy concepts (§4).
