# Art brief for Gemini: hero stance and floor tiles (2026-10-28)

From Mathew's review of the home screen mockups and the arena.

## 1. The hero's standing pose (highest priority)

**Problem.** Every current hero frame reads as half-crouched: knees bent, weight forward, as if caught mid-stride. That includes `hero_s0_idle_80`, `hero_s0_idle` and the three `hero_s0_armed_*` sheets. The armed sheets look like walk frames with a gun added. The game uses idle whenever the diver stops, and the home screen shows it large, so the pose matters a lot.

**What Mathew wants.** A confident, planted stance, holding the Gun of the Day.

- Upright spine, head level, shoulders square to a front three-quarter view (facing the camera, turned slightly right).
- Straight legs, feet planted shoulder-width apart, flat on the deck: no bent knees, no raised heel, no lean.
- Weight centred over the feet.
- Two-handed low-ready grip: the gun angled slightly down across the body, held in both hands. Keep the hands on the gun, not floating.
- Breathing idle: 4 frames, and only the chest and pack rise by 1 px. The legs and feet do not move between frames.
- Keep the established look: mint suit, gold visor, lavender pack visible over the shoulders, no backpack-only back view.

**Match the existing character exactly (Mathew, after the first concept sheet).** The "Full Chromakey Concept Sheet" drifted into a different character. Poses 1 and 2 on it are the right stance; the body is wrong. See `docs/art-ref/2026-10-28-hero-reference.png` (our hero on the left, the concept on the right).

Keep, from our hero (`_explore/hero_halo_v4_64.png`, `hero/hero_s0_walk.png`):

- **Halo-style Spartan diver**, not a cartoon astronaut.
- Tall, slim, realistic proportions (about 7–8 heads) with athletic limbs. Not chibi: no short legs, no big hands.
- An **angular Spartan helmet** with a narrow gold visor slit and a crest. Not a round bubble helmet with a big faceplate.
- Segmented armour plates on the chest, shoulders and thighs, with the teal undersuit showing at the joints.
- A **small, flat lavender EVA pack** sitting flush between the shoulder blades, with collar tubes. Not a big round tank sticking out.
- Boots are part of the mint armour, in the same teal family. No separate dark grey boots.
- Colours: armour mint `#7CF5D0` with shade `#3FC9A4`, a gold visor, a lavender pack `#B9A4FF`.

Same character, new pose: redraw poses 1–2 on this model.

**Files**

| File | Size | Frames | Notes |
| --- | --- | --- | --- |
| `hero/hero_s0_stand_pistol.png` | 80×80 | 4 | plasma pistol |
| `hero/hero_s0_stand_rifle.png` | 80×80 | 4 | plasma rifle |
| `hero/hero_s0_stand_shotgun.png` | 80×80 | 4 | trench shotgun |
| `hero/hero_s0_stand.png` | 64×64 | 4 | no gun, the same stance (fallback) |
| `hero/hero_menu_pose_<gun>.png` | 160×160 | 1 | a large hero pose for the home screen, one per gun; the same stance with a little more detail |

Anchor the feet at the bottom centre ([40, 76] for 80 px, [32, 60] for 64 px). Register each file in `assets/manifest.json`, and run `verify_art_guardrails.py`.

## 2. Floor tiles (the arena)

**Problem.** Mathew finds the floor boring: it reads as one flat, repeating grid of plates. It has no light, no story and no sense of place.

**Direction.** A flooded research station deck that looks lived in and dangerous. Same palette (navy and indigo plates, cool light, warm only for hazards).

- **Tile variety (32×32):** plain plates in 3 wear levels, plates with rivet seams, a lit floor grate with a soft cyan glow beneath it, a drain with moving water, a hazard-striped edge, a cracked plate with a dark seep, and a cable run (straight and corner).
- **Large decals (64×64 or 96×96), placed rarely:**
  - a painted lab marking (a deck number, "SECTOR 4");
  - a scorch mark;
  - a puddle with a sheen;
  - a broken light panel;
  - kelp creeping through a grate.
- **Light overlay:** a 128×128 seamless caustic light texture, 4 frames, meant to sit over the floor at low opacity, so the water feels present.
- **Per-floor tint idea (optional):** the deeper floors read darker and greener. The code can tint, so a neutral set is fine.

Register them as `world/floor_*`, `world/decal_*` and `world/caustics.png`. The renderer already picks `world/floor_*` variants by weight, and Claude will wire the decals and the caustic overlay.

## 3. Not needed yet

The home screen background waits for Mathew to pick one of the three mockup directions (abyss window, containment tank, station corridor).
