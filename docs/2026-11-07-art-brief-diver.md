# Art brief: the diver and the guns

**For:** the art agent (Gemini). **From:** Mathew, via Claude. **Status:** provisional (2026-11-07). Mathew judges by playtest and by the review GIFs.

## 0. The quality bar (read before every batch)

This restates the DOSE bible's bar (`docs/2026-11-07-dose-bible.md` §10.0) for the diver.

1. **Pixel art from the image model, never shapes from code.**
   - Every frame is generated as pixel art by the image model.
   - No `ImageDraw`/PIL shapes, procedural fills or pasted-on pieces.
   - A script may only do mechanical jobs on a finished drawing: cut frames, key out the background, snap to the palette.
   - If a frame is wrong, regenerate or edit it in the model.
2. **Every frame is a new drawn pose.**
   - Never take one still and slide, rotate or scale parts of it.
   - The code never rotates or scales the diver's body. The guns are covered in §4.
3. **Animation principles, every time:**
   - anticipation before big moves;
   - easing: frames bunch near the ends of a move;
   - overshoot and settle on loose parts (the air hose, the tank, the arms);
   - constant volume;
   - one light direction (top left).
4. **No boiling.**
   - Pixels that shouldn't move stay identical between frames.
   - Outlines stay 1 px and unbroken (`#0B0A1F`).
   - Alpha is binary.
   - Loops are seamless.
5. **Readable at 1x on a phone** against the deck floor, not just at 4x.
6. **Unique.**
   - The diver is our own design. Keep the mint suit, the round helmet, the dark visor with one glint and the lavender tank (`docs/art-spec.md` §4).
   - The references below are for principles only.
   - If a player could name the game a pose came from, redo it.
7. **Review before moving on.**
   - Each batch ships every frame at 1x and 4x, plus an animated GIF of each animation at 1x and 2x, in `assets/hero_review/`.
   - Mathew approves the GIFs before the next batch starts.

Also apply `docs/2026-11-02-art-brief-sprite-quality.md` and `docs/ART-GUARDRAILS.md`: colour roles, the warm player palette and the hero size.

*As of 2026-11-07, the DOSE bible, ART-GUARDRAILS and the mythics brief are not on `main` yet. The bible is on the `docs/splice-bench` branch; the other two are in the main checkout's working tree.*

## 1. Why: what's wrong today

Mathew (2026-11-07): the walk "doesn't even look great". When the diver stands still the gun disappears, and when it moves the gun appears. The character should "feel a bit more".

What the code does today (`src/render/hero.js`):
- **Standing** draws `hero_s0_stand_<gun>` (80 px), with the day's gun painted into the hands. That gun can't aim; it only flips left and right.
- **Walking** draws `hero_s0_walk` (64 px), an older sheet with a small dark rifle painted at the hip. The code then draws a separate gun sprite on top, shrunk to fit 28 × 24 and rotated to the aim. So the gun changes shape, size and position every time the diver starts or stops moving.
- **Dash** has the hip rifle again. **Flinch** is a red silhouette.
- **The walk barely moves:** the legs shuffle, with no stride, lean or arm swing.
- **Unused sheets:** `hero_s0_walk_<gun>` and `hero_s0_armed_<gun>` sit on disk, and the code never draws them.

## 2. The direction (decided by Mathew, 2026-11-07)

- **Four directions.** The body turns to face where the diver aims: **down** (toward the camera), **up** (back to the camera), and **side** (drawn facing right; the code mirrors it for left).
  - The body faces the **aim**, not the movement, so the diver can run one way and shoot another.
  - The legs play the run forwards or backwards to match. Backpedalling already reverses the frames.
- **The gun is never painted into the body.** Body frames are gun-free. The gun is its own sprite, always drawn, so it can never pop in or out.

Borrowed from (provisional):
- **Enter the Gungeon:** the body turns to the aim, the gun is a separate sprite, the hands come with the gun, and the gun draws behind the body when aiming up.
- **Nuclear Throne:** a big muzzle flash, kickback and an ejected casing on every shot make even a small gun feel heavy.
- **Celeste:** squash and stretch on the dash, and secondary motion (her hair; our air hose and tank) that sells speed.
- **Hyper Light Drifter:** a run cycle with weight, the body dipping on each footfall.

## 3. The body: three directions × four animations

**Frame size** 80 × 80, anchor at the feet `[40, 72]`, the same as the current 80 px sheets. The diver is about 56–64 px tall (28–32 world units, ART-GUARDRAILS §2). **The empty hand pose:** the gun arm is held forward and bent, ready to take the gun, with no hand drawn at the grip. The gun sprite brings the gloved hands (§4).

| Sheet | Frames | fps | What it shows |
|---|---|---|---|
| `hero/diver_<dir>_idle` | 6 | 6 | Breathing: the chest and tank rise and fall 1 px, the hose sways and settles, and one bubble leaves the tank valve. Planted, alert stance, weight on both feet. |
| `hero/diver_<dir>_run` | 8 | 12 | A real stride: contact, down, pass, up, for each leg. The body dips on contact, leans into the run (side), the free arm swings, and the hose and tank lag a frame behind. |
| `hero/diver_<dir>_dash` | 4 | 16 | 1 anticipation crouch, then 2 stretched frames low and long along the dash, then 1 recovery. Volume stays the same. Code adds the jet plume and afterimages. |
| `hero/diver_<dir>_hit` | 3 | 12 | Knocked back: the head snaps back, the arms flare, then the diver recovers. The code still adds the red flash over it. |

`<dir>` is `down`, `up` or `side`, which makes 12 sheets and 63 frames.
- **Down:** visor and chest toward us, tank peeking over a shoulder.
- **Up:** the tank and hose are the main shapes, and the helmet's back is readable.
- **Side:** a clear profile, with the visor glint on the facing side.

**Slot sheets.** For each body sheet, also deliver `<sheet>_slots` with the six paper-doll points per frame: helmet, armL, armR, back, legs, aura (as `hero_s0_walk_slots.png` does today). Add the **grip** point: where the gun's handle sits, per frame. The code hangs the gun on it.

## 4. The guns: one sprite each, hands included

There are three guns of the day (`src/shots.js`): **pistol** (plasma cutter), **rifle** (plasma carbine) and **shotgun** (trench double-barrel). Keep their current looks, redrawn so they sit at the diver's scale.

- **Drawn at final size, never scaled by code.** About 20–26 px long for the pistol and 28–34 px for the rifle and shotgun, on a 48 × 48 frame. The anchor is at the grip.
- **Five aim angles,** drawn as frames: straight up, up-right 45°, right, down-right 45°, straight down. The code mirrors them for the left side, so that's 8 directions in all.
  - The code draws the frame nearest to the aim. The shots still fly at the exact angle.
  - *Claude's call, to keep pixel art unrotated. If the steps look jumpy, the fallback is free rotation of the right-facing frame.*
- **Gloved hands are part of each gun frame:** one hand on the grip, and for the rifle and shotgun one on the fore-grip, in suit mint.
- **Firing frames,** per angle, after the rest frame:
  - **pistol:** 2 frames, a sharp kick up and back, then settle;
  - **rifle:** 2 frames, a small fast shake (it fires often, so the kick is small);
  - **shotgun:** 3 frames, a big shove back, then the pump racked, then return.
- Sheets: `hero/gun_<id>` with frames ordered angle by angle (`[rest, fire1, fire2(, fire3)] × 5 angles`). Each frame's muzzle pixel goes in the manifest as `muzzle`.
- **Muzzle flash:** `hero/flash_<id>`, 3 frames, played once at the muzzle.
  - pistol: a tight hot star;
  - rifle: a small, quick flash;
  - shotgun: a wide cone burst.
  - Warm player colours only.
- **Ejected piece:** `hero/eject_<id>`, 4 frames of a small thing tumbling. Gemini decides what fits each gun: a spent heat cell, a shell, a bubble burst.

That's 50 gun frames (pistol 15, rifle 15, shotgun 20), plus 9 flash frames and 12 eject frames.

## 5. Batches, in order (each one waits for Mathew's GIF approval)

| Batch | What | Why this order |
|---|---|---|
| **H-01** | `diver_side_idle` and `diver_side_run`, plus `gun_pistol` (right angle only) in a mock-up GIF of the diver running and shooting | The look test: if the run and the held gun feel right here, everything else follows this model. |
| **H-02** | `down` and `up`: idle and run | Turns the diver. |
| **H-03** | `dash` and `hit` for all three directions | The moves. |
| **H-04** | All three guns, all five angles, firing frames, flashes and ejects | The guns. |
| **H-05** (optional) | `diver_down_death`: 6 frames of the visor cracking and the suit slumping | Replaces the code's tilt-and-sink, which rotates the sprite. Only if Mathew wants it. |

## 6. Code side (Claude, alongside; placeholders until each sheet lands)

| Brief | What |
|---|---|
| **K-01** | Pick the direction from the aim (within 45° of vertical gives up or down, else side). Draw the gun behind the body when facing up. Each `diver_*` sheet falls back to today's sheets until it exists. |
| **K-02** | Hang the gun on the `grip` slot. Choose the angle frame, play the firing frames on each shot, the flash at `muzzle`, and the eject with a little gravity. Per-gun kickback moves the gun by whole pixels. Drop the 28 × 24 shrink. |
| **K-03** | Feel: silt puffs on run contact frames, a 1 px body kick on shotgun shots, and dash timing matched to the 4 frames. |
| **K-04** | Retire the stale sheets (`hero_s0_walk`, `stand_*`, `armed_*`, `walk_<gun>`, `idle_80`) once the new set covers them. Add a card per sheet on `/preview.html`. |
| **K-05** | Paper-doll pieces and damage stages (art spec §4.2) per direction. Today's pieces are drawn for one view. Until direction variants exist, pieces hang on the per-direction slots, and back-slot pieces draw in front when facing up. |

Nothing here touches the sim, so balance and the board's sim version are untouched.

## 7. Coordination
- **The mythics brief** (`docs/2026-11-07-art-brief-mythics.md`) adds hero pieces. Those pieces need the per-direction slots from this brief, so draw them against the new `side` model once H-01 is approved.
- `docs/art-spec.md` §4.1 (64 × 64, 4 animations, a wrist launcher) is superseded for the diver by this brief once H-01 lands. Claude updates the spec then.
