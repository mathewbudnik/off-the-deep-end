# Diver cleanup pass: fix the existing diver, pixel by pixel

**Changed (Mathew, 2026-12-07):** the sheets are now regenerated with Gemini's image model, using the live sheets as references, not hand-edited ("No hand-drawn coded pixels. They just don't look good."). The targets below (palette channels, lone pixels, interior black, the face, the grip hand, frame consistency, the outline) are now the acceptance checks for each generated sheet. "How it's done" is replaced by CLAUDE.md item 8.

**Decision (Mathew, 2026-11-22):** no new character and no generated sprites. Take the **current** diver and clean it up: recolour and reshape individual pixels until the art style is consistent and every pixel feels deliberate.
**Supersedes:** the diver v2 brief (`docs/2026-11-21-diver-artist-brief.md`) as the plan. The v2 brief's palette channels (§3) are still the colour target here, so suits recolour the whole body.
**Why:** the critique (`docs/2026-11-21-diver-redesign.md`) found the current diver muddy:
- 79 colours;
- 26% interior black seams;
- 28% lone specks;
- only 16% mint;
- a raised empty hand above where the rifle hangs.

## Scope

Only what the game shows. In play the diver is always `diver_e_*`, mirrored for the left side (`hero.js` `heroFacing`). The personnel file shows `diver_s_idle`.

| Sheet | Frames | Order |
| --- | --- | --- |
| `diver_e_idle` | 4 | 1st: this sets the look; Mathew approves it before the rest |
| `diver_e_run` | 5 | 2nd |
| `diver_e_hit` | 6 | 3rd |
| `diver_e_dash` | 6 | 4th |
| `diver_s_idle` | 4 | last (personnel file only) |

**Keep:**
- the silhouette, the frame count, the 80 × 80 frame size;
- the feet on `[40, 71]`, the timing and the `_slots` sheets;
- the level of detail Mathew likes.

Each cleaned sheet is a drop-in replacement, so no code changes.

## The fixes, in order

1. **Snap to one palette.** Every pixel goes to the 17 colours in the v2 brief §3. Do this by hand-picked mapping per part, not nearest colour, because nearest colour turns the grey-teal metal into mud. Merge the near-duplicate purples and grey-teals into one ramp each.
2. **Decide what each part is made of, then colour it as that.**
   - **Suit plates:** helmet, shoulder, chest plate, thigh and shin plates. Use the mint ramp exactly, so every suit recolours them.
   - **Accent:** tank, hose, rebreather. Use the lavender ramp.
   - **Undersuit:** joints, belt, gloves. Use the dark ramp.

   The chest and torso are lavender and black today, so suits change only the helmet (25% of the figure). Target: mint covers at least a third of the figure.
3. **Remove the confetti.**
   - **Lone pixels:** delete every one whose colour no neighbour shares, apart from the visor glint and deliberate rivets. Target: under 8% of the figure (now 28%).
   - **Interior black:** turn the black seams that cut plates into islands into the plate's own shade. Keep black only on the outer outline and between parts that overlap. Target: under 10% (now 26%).
   - **Helmet scratches, hip clip and tank specks:** remove them, or make each one a clean 2-pixel shape.
4. **The face (Mathew decides):** today it's a black gas mask with one red eye, and red is the enemy colour. Proposed, provisionally: keep the mask's shape, and make the eye a short orange visor slit (`#FF4500` with a `#C42B00` shade and one white glint pixel), as on the October diver. The other option is to keep the red eye.
5. **The hand and the rifle.** The front hand is raised and pointing at y≈32, but the game hangs the rifle at chest height (y≈42). Redraw that hand as a closed glove at the grip point in every frame, so the rifle sits in it. Then move the `grip` marker in `_slots` onto the glove.
6. **Consistency across frames.** The same part has the same colours and the same pixel shapes in every frame. In the idle, only the breathing pixels may change (the 11-08 brief's boiling rule).
7. **The outline.** A 1 px dark outline all round, using the outline channel colours, so the diver separates from the dark teal floor.

## How it's done

- **Hand-edit pixels** in Aseprite or a pixel editor. Scripts may only map whole colours (step 1) and measure. Reshaping is judged by eye, never generated, and parts are never moved or rotated by code.
- **Put drafts in `assets/hero_review/diver-cleanup/`** under the same names as the live sheets (`diver_e_idle.png`, `diver_e_idle_slots.png`, and so on).
- Run `node tools/stage_review.mjs`, then check `diver-review.html`. It shows each cleaned sheet above the live one at phone size, with the rifle and suit buttons. Mathew checks `https://review.daily-lab.pages.dev/diver-review` after an upload.
- **Report the numbers per sheet** in `docs/agent-handoff.md`: colours, mint %, lone-pixel %, interior-black %, and the share of suit-channel pixels that change under BURN TEAM.

**When Mathew approves a sheet,** Claude:
- copies it over the live one, keeping the old one under `assets/hero_review/legacy/`;
- updates the manifest's grip slots;
- runs `node --test`, `tools/verify_build.mjs` and `tools/verify_art_guardrails.py`.
