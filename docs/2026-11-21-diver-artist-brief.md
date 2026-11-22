# Art brief: the Daily Lab diver v2 (base suit plus colour schemes)

> **Superseded 2026-11-22** by `docs/2026-11-22-diver-cleanup-pass.md`. Mathew chose to clean up the existing diver instead of making a new one. Only §3's palette channels still apply.

**For:** Gemini first (Mathew 2026-11-21: "we'll try with Gemini first"). If Gemini's sheets don't pass Mathew's look, the same brief goes to a hired pixel artist (§9).
**From:** Mathew, drafted by Claude, 2026-11-21. **Status:** active. It replaces `docs/2026-11-08-art-brief-diver-8dir.md` for the diver's look, palette, directions and gun hands. That brief's §2.3 procedure and §6 code notes still apply where this one doesn't override them.
**Gemini: start at §10.** It says exactly what to make, where to put it and how it's checked.
**Why:** Mathew finds the live PixelLab diver muddy and unfinished (critique: `docs/2026-11-21-diver-redesign.md`). The diver must hold guns properly, turn without looking odd, and take every suit colour cleanly.
**Images to attach:** `docs/art-ref/diver-redesign/2026-11-21-suits-on-both-divers.png`, `assets/hero/hero_menu_pose_rifle.png`, `assets/hero/diver_side_idle.png` (frame 0), `assets/hero/diver_e_idle.png`, `assets/hero/hero_weapon_plasma_rifle.png`.

## 1. The game, in two lines

Daily Lab is a top-down phone roguelite. A diver in a mint containment suit fights mutants in a flooded lab; the gun auto-aims, and the player only moves and dashes. The diver is about 50 pt tall on a phone, so it must read instantly against a dark teal floor and orange or violet enemies.

## 2. The character

A small, chunky, cartoonish diver in a sealed containment suit. Mathew likes both existing versions for different reasons:
- **the October chibi** (`hero_menu_pose_rifle`, `diver_side_idle`): mint plates you read at a glance, a wide orange visor band, a lavender rebreather jaw and tank, and a friendly shape;
- **the current diver** (`diver_e_idle`): more detail and a more finished feel.

**The brief: the October chibi's shapes and colours, finished to the current diver's level of detail.** The helmet is big and the legs short. Keep it cartoonish, not gritty.

**Must keep:**
- the mint armour plates, as the dominant colour;
- one wide visor band, orange on the standard suit, with one white glint pixel;
- the rebreather jaw, the hose and the back tank in a second colour;
- the dark undersuit showing at the joints.

**Must avoid:**
- a black gas-mask face or a single red eye (red is the enemies' colour);
- noise: no lone specks, no scratches, no dither;
- black seams cutting the body into islands. Detail should come from plates and shading, not from more lines.

## 3. Built for colour schemes (the most important technical rule)

The player unlocks suits. Each one recolours the same drawn diver. Today the recolour only reaches 25% of the current diver: the helmet changes and the body stays purple and grey (attached image). The October chibi takes 66%, because it was painted in exact suit colours. So the new diver is painted in **channels**, and each channel uses **only its own exact colours**:

| Channel | Where | Colours | Swaps per suit? |
| --- | --- | --- | --- |
| **Suit** | armour plates: helmet, shoulders, chest, shins, boots | 4 (highlight, main, shade, deep) | yes, every suit |
| **Accent** | rebreather jaw, hose, tank, small trim | 3 (light, main, dark) | yes (PIT CREW's red tank, for example) |
| **Visor** | the visor band | 2 + 1 white glint pixel | yes |
| **Undersuit** | flexible suit at the joints, belt, gloves | 3 dark tones | no |
| **Outline** | the 1 px outer line and the deepest shadow | 2 | no |
| **Metal** | small fixed bits (valve, buckle) | at most 2 | no |

- **The exact palette, 17 colours.** Snap to these and nothing else; no anti-aliasing and no semi-transparent pixels. The suit channel is the game's mint ramp (`src/suits.js` `MINT`), so the existing suits recolour it as they are.

  | Channel | Colours |
  | --- | --- |
  | Suit (highlight, main, shade, deep) | `#D9FFF3` `#7CF5D0` `#3FC9A4` `#1B3E45` |
  | Accent (light, main, dark) | `#B9A4FF` `#8B76D9` `#54469E` |
  | Visor (main, shade, glint) | `#FF4500` `#C42B00` `#FFFFFF` (the glint is one pixel) |
  | Undersuit (light, main, dark) | `#3B3456` `#2A253E` `#1F1B30` |
  | Outline (line, deepest shadow) | `#0B0A1F` `#151324` |
  | Metal (light, dark) | `#8A93A6` `#5A6070` |
- Never use a channel's colour outside its own zone. The game swaps colours by exact match.
- **Check:** we'll recolour your model sheet into three suits (BURN TEAM, FIELD MEDIC, RIME BLUE) before any animation starts. Each should look as finished as the standard suit.
- The patterned suits (racing stripes, a red cross, circuit traces, paint splatter, glitch) are repaints over the finished base. **They're not in this commission.** We'd quote them later, one suit at a time.

## 4. Size and format

- **Frame:** 80 × 80 px, feet on pixel `[40, 71]`, the diver about 54 px tall standing and about 28 px wide. That's the current diver's scale, so the game code doesn't change.
- **Light:** from the top-left in every direction.
- **Delivery:**
  - an `.aseprite` file per direction, with one layer per channel in §3, one tag per animation, and per-frame durations;
  - a PNG strip per animation (frames side by side, transparent background).
- **Grip marker:** a separate layer with one `#FF8000` pixel per frame where the gun's handle sits (see §6).

## 5. Directions and animations

The diver turns to face its aim. The game shows a front three-quarter (`se`) and a back three-quarter (`ne`), and mirrors each for the left side. The front and back views were where it looked weird. Like Enter the Gungeon, four facings drawn well read better than eight drawn badly. So:

**Phase 1 (this commission): `se` and `ne`.**

| Animation | Frames | Notes |
| --- | --- | --- |
| idle | 6 | Breathing: the chest and tank rise 1 px, and the hose sways a frame late. Feet stay planted. |
| run | 8 | A real stride: contact, down, pass, up, with the body bobbing 1–2 px. The tank bounces a frame late. |
| dash | 4 | Anticipation squash, two long low frames, then a settle with the hose overshooting. |
| hit | 3 | The head snaps back, the arms flare, then a recovery. |
| death | 6 | The visor cracks and the suit slumps and sinks. |

Plus **one portrait pose** (`e`, standing, holding the rifle) at the same 80 × 80, for the menus.

**Phase 2 (quote separately):** straight front (`s`) and straight back (`n`), and the same five animations.

## 6. Holding the guns (the Enter the Gungeon approach)

The gun is a separate sprite that rotates to aim; the body doesn't draw the gun. Today the body's drawn hand and the gun don't line up. So:
- **The body has no forward gun hand.** Arms are drawn short and relaxed at the sides. The grip marker sits at chest height in front of the body.
- **The hands come with the gun.** For each gun, draw a small **hands layer** (two gloves in the undersuit colours) that sits on that gun's sprite and rotates with it.
- **The guns themselves are fixed art.** The plasma rifle is `hero_weapon_plasma_rifle.png` (56 × 25), and it's the master design. **Don't redraw it; add the hands only.** Phase 1 covers the rifle; the pistol, shotgun and sniper hands come later.

## 7. Milestones (each approved by Mathew before the next starts)

1. **Model sheet:**
   - the base diver standing in `se`, `ne` and `e` on one sheet, plus the menu portrait with the rifle and hands;
   - our three-suit recolour test (§3).
2. **`se` idle and run**, delivered with GIFs. Mathew checks them on his phone in the game.
3. **The rest of phase 1:** `ne` idle and run, then dash, hit and death for both.
4. *(optional)* Phase 2 directions and the other guns' hands.

We pay per milestone. A quote should give a price per milestone and a rough number of days.

## 8. References for mood (not to copy)

- **Enter the Gungeon:** small cartoonish characters, a clear silhouette, and hands that live on the gun.
- **Nuclear Throne:** one bold accent colour per character, readable at tiny sizes.
- **Dead Cells' outfits:** the same body and moves with a different suit, and one feature that never changes (ours is the visor band's shape and place).

## 10. For Gemini: how to make it

Read `docs/2026-11-21-diver-redesign.md` (what's wrong now) and §2–§7 above (what to make), then work milestone by milestone (§7). Stop after each one and log it in `docs/agent-handoff.md`. Mathew approves each milestone before the next starts.

**Procedure, every sheet:**
1. **The image model draws it.** Generate the whole thing in one image: the model sheet (all poses side by side), or one animation strip with all its frames side by side, on a flat magenta `#FF00FF` background. Attach these every time:
   - this brief;
   - `assets/hero/hero_menu_pose_rifle.png` and `assets/hero/diver_side_idle.png` (the shapes and colours);
   - `assets/hero/diver_e_idle.png` (the level of detail);
   - once milestone 1 is approved, the approved v2 model sheet.
2. **Mechanical clean-up only, by script:**
   - slice the frames;
   - key out the magenta;
   - downscale to the 80 × 80 frame;
   - snap every pixel to the §3 palette;
   - move each whole frame by whole pixels so the feet sit on `[40, 71]`.

   **Never draw, move, rotate, recolour by region or add texture to body parts in code.** Earlier drops failed exactly this way (`docs/2026-11-08-art-brief-diver-8dir.md` §8): Python-drawn blocks and added dither. Anything wrong goes back to the image model.
3. **Keep the raw output.** Save the image model's unprocessed image beside the result as `raw.png`.
4. **Self-check before logging**, and redo anything that fails:
   - only the §3 colours, alpha only 0 or 255;
   - no lone pixels apart from the visor glint;
   - mint (suit channel) covers at least a third of the figure;
   - at most 10% of the figure's pixels are interior outline;
   - the grip marker is on every frame;
   - recoloured with `recolourPixels` into BURN TEAM, FIELD MEDIC and RIME BLUE, at least 90% of the suit-channel pixels change and nothing else does.

**Where files go.** Nothing in `assets/hero/` or `assets/manifest.json` changes until Mathew approves. The live diver stays in play meanwhile.

| Milestone | Files |
| --- | --- |
| 1. Model sheet | `assets/hero_review/diver-v2/model_sheet.png` (`se`, `ne`, `e` standing, no gun, 80 × 80 frames side by side), `model_sheet.raw.png`, `portrait_rifle.png` (the `e` pose with the master rifle and the hands), `rifle_hands.png` (the hands layer alone, on the rifle's 56 × 25 canvas), `suit_test.png` (the model sheet in mint, BURN TEAM, FIELD MEDIC and RIME BLUE) |
| 2. `se` idle and run | `assets/hero_review/diver-v2/diver_se_idle.png` and `diver_se_run.png`, each with a `_slots.png` twin (the `#FF8000` grip pixel per frame), `raw.png`, and GIFs at 1× and 4× |
| 3. The rest of phase 1 | the same pattern for `ne` idle and run, then dash, hit and death for both |

**After every drop:**
- run `node tools/stage_review.mjs`, which indexes the folder for the review page;
- open `http://localhost:8790/diver-review.html` and check every file shows there: animated at phone size, with the rifle on the grip marker and the suit buttons recolouring it.

Mathew checks the same page on his phone at `https://review.daily-lab.pages.dev/diver-review.html` once it's uploaded (`node tools/stage_review.mjs --deploy`, run by Mathew or by Claude with his OK).

**When Mathew approves a milestone,** Claude:
- moves its sheets into `assets/hero/` and registers them in the manifest with `"approved": true`;
- wires the gun hands and the exact-match suit recolour (accent and visor channels too);
- makes the diver draw at a whole number of screen pixels;
- runs `node --test`, `tools/verify_build.mjs` and `tools/verify_art_guardrails.py`.

**If Gemini's sheets keep failing the look,** Mathew sends this brief to a pixel artist (§9). Say so plainly in the handoff rather than shipping a weak sheet.

## 9. Where to look for an artist (for Mathew)

- **Where to post:** itch.io artist pages, r/gameDevClassifieds, #pixelart on Bluesky or X, and Fiverr.
- **Who to pick:** someone whose portfolio already has animated top-down characters at about 50 px, ideally with a palette-swap or skin example.
- **What to send:** this brief and the attached images.
- **Quotes:** get two or three. Rough expectation for phase 1: a few hundred to a couple of thousand dollars. That's a guess to check against the quotes, not a quoted rate.
