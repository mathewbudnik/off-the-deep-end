# Diver redesign: critique and proposal

**From:** Claude, 2026-11-21, for Mathew. **Status:** the critique stands. Options A, B and C are **dropped**: Mathew prefers the detailed, cartoonish diver, and wants it drawn by an artist rather than generated or hand-pixelled by Claude. The way forward is `docs/2026-11-21-diver-artist-brief.md`.
**Fits:** visual overhaul slice V5 ("Diver and hits") in `docs/2026-11-18-visual-overhaul-plan.md`.
**Mockup:** `docs/art-ref/diver-redesign/2026-11-21-now-vs-options.png` (now, A and B at phone scale on the real floor, then close-ups with the master rifle mounted the way `drawWeapon()` mounts it).

Mathew's verdict: "a lot of muddy details and it looks funky. It just doesn't feel finished at all." He's right, and the causes can be measured.

## 1. What is actually on screen

- In play only **one** drawn direction ever shows: `diver_e_*`, mirrored. `heroFacing()` turns `n` into `ne` and `s` into `se`. `se` and `ne` aren't approved, so both fall back to `e`. The approved `s` and `n` sheets appear only on the career screen (`diver_s_idle`).
- The live sheets are `diver_e_idle` (4 frames at 4 fps), `diver_e_run` (5 frames at 10 fps), `diver_e_dash` (6) and `diver_e_hit` (6). They are PixelLab output with a mint recolour.
- On a phone the diver is about 50 pt tall. The canvas draws 3 px per arena unit and the sprite is 2 art px per unit, so **each art pixel lands on 1.5 canvas pixels**. Nearest-neighbour at 1.5× doubles every other pixel, so 1-px detail flickers between 1 and 2 pixels wide and runs together.

## 2. Critique of the sprite (`diver_e_idle` frame 0)

| Measure | Live diver | What it means |
| --- | --- | --- |
| Colours | **79** (the brief allows 12) | Dozens of near-duplicate purples and grey-teals. This is the mud. |
| Near-black pixels inside the body | **26%** | Black seams cut the body into about 20 islands, so at phone size it reads as black-and-purple confetti. |
| Lone pixels (no neighbour shares their colour) | **28%** | Specks: helmet scratches, red dots on the tank, a white hip clip. They're noise at 50 pt. |
| Mint share of the figure | **16%** (lavender 19%) | The "mint diver" is mostly black and purple. The mint survives only on the dome, one chest disc and the knees. |

1. **The face says enemy.** A black gas mask with a single red eye on the side reads as a robot or skull. Red is the game's enemy and damage colour. The October model's wide orange visor band, the friendliest and most readable shape the diver had, is gone.
2. **The silhouette is lumpy.** The helmet, mask, tank and torso merge into one blob. The legs are short broken stubs, and a pointing claw hand sticks out at head height.
3. **The rifle isn't held.** The art's hand is raised to y=32 with the fingers pointing. The code clamps the gun down to chest height (`GRIP_TORSO`, y=42), so the master rifle hangs 10 art px **below an empty hand**. That is the "not held in the hands correctly" Mathew saw.
4. **The rifle and the suit share a colour.** The rifle is dark purple and the torso is lavender and black, so the gun disappears into the chest when aiming down-right.
5. **Animation:** the idle at 4 fps barely breathes, and the run is 5 frames, so a stride is about 2.5 beats and the legs shuffle. The hit and dash frames rotate the whole body like a code rotate, not like a pose.
6. **Against the world:** the raptor is one flat orange shape with a clean outline, and it reads instantly. The diver is the noisiest sprite on screen, which breaks V5's own done-line ("the diver is the first thing you spot in a busy frame").

## 3. What to keep

These are the tasteful parts, from the October model (`hero_menu_pose_rifle`, `diver_side_idle` frame 0) that the live sheet lost:
- **The mint armour as the dominant colour** (the project rule);
- **the wide orange visor band** with one white glint;
- **the lavender rebreather jaw, hose and back tank** as the single accent colour;
- **the dark undersuit** at the joints;
- the chunky, chibi diving-suit proportions (a big helmet, short legs).

## 4. Options

**A. Clean up the live frames** (palette snap, lift the interior black, recolour the torso to mint). Mockup column A: it turns ghostly and stays noisy, because the underlying drawing is a downscaled AI image. **Not recommended.**

**B. Chunky hand-pixelled redraw (recommended, provisional).** One art pixel per arena unit: about 28 px tall, 14 colours, drawn on a 40-px grid and stored 2× in the existing 80×80 frames. So **no code, manifest or slot changes are needed**, and every art pixel becomes exactly 3 canvas pixels (5 device px on a 3× iPhone) instead of 1.5.
- Borrowed from **Nuclear Throne** (characters about 24 px, one bold accent each, readable at any zoom) and **Enter the Gungeon** (Gungeoneers about 20–24 px, simple shapes, the gun as a separate sprite in a drawn hand). It is also the overhaul plan's own art rule 1 (1 art px per arena unit), which the diver currently breaks.
- **The rules it obeys:** every outline pixel is the dark `#0B0A1F`; no lone pixels apart from the visor glint; mint covers at least a third of the figure; lavender appears only on the jaw, hose and tank; and the hand is drawn at the grip point, so the rifle sits in a glove.
- **Animation, east only** (the only direction shown): idle 4 frames with a 1-px breath and a hose sway; run 6 frames with a real contact, pass and push-off stride; dash 4 (squash, stretch, stretch, settle); hit 3 (snap back, flare, recover). That's 17 frames, all hand-placed.
- **Cost:** the redraw can't keep PixelLab's detail. The trade is fewer pixels that each count.

**C. Commission B from an image model** (PixelLab or Gemini), using the B sketch as the reference. Faster, but drift and noise are what produced today's sprite, so B's rules become checker gates either way.

## 5. If B is picked: landing plan

1. Mathew approves the east idle frame (iterate on the sketch until it's right).
2. Draw the run, dash and hit sheets, plus review GIFs at 1× and phone scale.
3. Overwrite `diver_e_*` with the same sizes, anchor and grip, keeping the old ones under `assets/hero_review/legacy/`.
4. Pass `node --test`, `verify_build.mjs` (ALL GATES PASSED) and `verify_art_guardrails.py`.
5. Mark V5's diver half done in the overhaul plan.
