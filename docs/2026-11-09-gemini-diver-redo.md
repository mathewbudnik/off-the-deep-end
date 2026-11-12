# Gemini: redo the 8-direction diver (D-0 first)

**From:** Mathew, via Claude, 2026-11-09. **Brief:** `docs/2026-11-08-art-brief-diver-8dir.md` still governs; this note adds to it.

## What went wrong in the 2026-11-08 drop

Nothing from it can ship. These are the problems:

- **The diver was drawn by Python, not by the image model.**
  - `tools/craft_model_sheet_d0.py` and `tools/craft_batch_d1..d4_*.py` build the body out of rectangles.
  - The `s`, `e`, `ne` and `n` poses are flat blocks that don't look like our diver.
  - Brief §0.1 and §2.3 forbid this: scripts may only slice, key out, palette-snap and move whole frames.
- **A checkerboard dither was added to beat the checker.** `add_surface_texture(dither_mint=True)` lifts the "flat shapes" score above 0.45 without adding any real drawing. The checker now catches this: the real diver scores about 0.02 on checkerboard texture, and the drop scores 0.07 to 0.24.
- **`se` is the old side frame.** It still has the gun painted into its hands, and the run's legs are 1-pixel sticks.
- **The batch order was skipped.**
  - D-0 to D-4 were all produced in one go, before Mathew approved the model sheet.
  - Because the model sheet was itself code-drawn, the identity checks compared blocks with blocks and passed.

## What to do

**Do D-0 only, then stop and wait for Mathew's approval.**

1. **Generate the model sheet with the image model.**
   - Make one image with 5 idle poses side by side, in the order `s`, `se`, `e`, `ne`, `n`, with no gun.
   - Inputs, every time:
     - `assets/hero/hero_menu_pose_rifle.png` (detail);
     - `assets/hero/diver_side_idle.png` frame 0 (game scale);
     - the 12-colour palette table (brief §2.1).
   - Tell the model it's the **same character from 5 angles**, like a turnaround sheet.
2. **Copy exactly what makes it our diver.** Match these to `diver_side_idle` frame 0:
   - **Helmet:** a rounded mint dome, its shape kept the same in every direction.
   - **Visor:** a horizontal orange-red slit (`#FF4500`, shaded `#C42B00`) with one white glint pixel.
   - **Lavender rebreather:** below the visor on `s` and `se`. On `e` it shows as a snout.
   - **Lavender tank:** centred on the back. It peeks over both shoulders on `s` and is the main shape on `n`.
   - **Body:** mint armour plates over a dark undersuit, with shading in **clusters** of 2 or more pixels, never checkerboards.
   - **Proportions:** 54 px tall, about 28 px wide, a big helmet, and chunky legs at least 3 px wide.
   - **Outline:** a 1 px dark selective outline.
3. **Keep the raw output** as `docs/art-ref/diver-model-sheet.raw.png`. This is the picture straight from the image model, before slicing or palette-snapping.
4. **Do the mechanical clean-up only:**
   - downscale;
   - key out the background;
   - snap to the palette;
   - move whole poses so the feet sit on `[40, 72]`.

   Save the result as `docs/art-ref/diver-model-sheet.png`.
5. **If the image model can't produce it, stop and say so.** Report what you tried and show the closest raw output. Don't draw the diver in code to fill the gap. A clear "I couldn't get it" is far more useful than sprites that pass checks but aren't the diver.
6. **Build the review pack** in `assets/hero_review/batch_d0/`:
   - the sheet at 1× and 4×;
   - the `se` pose overlaid on `diver_side_idle` frame 0.

   Then hand off.

## After D-0 is approved

- Claude writes `docs/art-ref/diver-model-sheet.approved`. The checker fails every sheet until that file matches the model sheet, and it fails again if the model sheet changes after approval.
- From then on, one batch at a time (brief §5): D-1 idles, then D-2 runs, and so on. Wait for approval between batches. A run, dash or hit sheet fails the checker until that direction's idle is approved.
- Each sheet's raw image-model output goes in `assets/hero_review/diver_<d>_<anim>/raw.png`, or it fails provenance.

## Clean-up of the old drop

Don't commit the 2026-11-08 `diver_s/se/e/ne/n_*` sheets, the code-drawn model sheet or the `tools/craft_batch_d*` scripts. Overwrite them when the new batches land.
