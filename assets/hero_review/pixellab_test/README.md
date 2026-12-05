# PixelLab MCP diver test (2026-12-04)

A test, not a redraw. 5 generations spent (trial account: 13 → 8 left). Nothing outside this folder was touched.

## What was made

| Call | Tool | Cost | Result |
| --- | --- | --- | --- |
| Body, arms relaxed, 8 directions, 80×80, low top-down | `create_character` v3 | 2 | `raw/body_rot_*.png`. Clean and on-brief |
| East run, 6 frames | `animate_character` template `running-6-frames`, east only | 1 | `raw/zip/Idle/animations/run_test/east/`, `raw/run_east_6f_strip.png` |
| Gloves on the real plasma rifle (img2img, keep 300) | `create_image_pixflux` | 1 | `raw/rifle_gloves_pixflux.png`. **Failed**: rifle redrawn, orange trim lost, no gloves |
| East body holding a rifle (img2img, keep 150) | `create_image_pixflux` | 1 | `raw/body_east_holding_rifle_pixflux.png`. **Failed**: no rifle, muddier suit |

Priced but not made:
- `character_equipment make_item` (a "hands" item) would cost **7** generations. According to PixelLab's help text it is drawn to the body's own pose, so it would not be an aim-rotating layer (not verified).
- `dress_animation` to put that item on the run can't be priced until an item exists.
- A rifle-holding `create_character_state` would cost 10.

PixelLab character id: `ac05923a-608c-4bf2-8ea8-2b1e53b13e3b` (east and NE could still be animated from it).

## Showcases (on `#15133A`; the current `diver_e_idle` frame 0 is always first)

- `showcase_east_idle_{1x,4x}.png`
- `showcase_north_east_{1x,4x}.png` (current e, current ne, new ne)
- `showcase_east_run_{1x,4x}.png` (current e idle, current e run ×5, new run ×6) and `run_east_4x.gif`
- `showcase_all_8_rotations_{1x,4x}.png`
- `showcase_rifle_gloves_overlay_{1x,4x}.png` (current diver, real rifle, PixelLab version)
- `showcase_east_rifle_pinned_{1x,4x}.png`: free composite, the real rifle pasted at chest height on the new east idle and the 6 run frames, with no hands. It shows how the body reads with a pinned gun.
- `showcase_east_holding_rifle_{1x,4x}.png`

Note: the live `diver_ne_idle.png` is a block placeholder, so the north-east comparison is against that.

## Numbers (`measure.py` in this folder, same script on both; it reproduces the cleanup doc's figures for the live sheet)

| Sprite | Colours | Mint % | Lone px % | Interior black % | Height px | Feet y |
| --- | --- | --- | --- | --- | --- | --- |
| live `diver_e_idle` | 79 | 16 | 28 | 27 | 58 | 69 |
| live `diver_e_run` | 78 | 17 | 27 | 26 | 58 | 69 |
| PixelLab east | 64 | 22 | 32 | 13 | 73 | 76 |
| PixelLab north-east | 64 | 20 | 28 | 11 | 72 | 75 |
| PixelLab east run (avg) | 88 | 22 | 37 | 15 | 66 | 72 |

All alpha is 0 or 255. "Mint" counts any mint hue. PixelLab's mint is a greyer teal, not exactly `#7CF5D0`; v3 takes no palette.

## Verdict

- **Cleaner than the live diver? Partly.**
  - It reads far better: an orange visor band, a lavender tank and hose, mint plates, no red eye, and half the interior black.
  - The face isn't fully on-brief, though. At 8x the rebreather jaw is a dark grey-navy respirator, not lavender, so the lower face still reads as a dark mask under the orange visor.
  - By the numbers it isn't clean yet: lone pixels are the same or worse (28–37%), it uses 64–88 colours, and the mint is off-ramp.
  - It would still need the palette snap and de-speckle from the cleanup pass.
  - It is also too big: 73 px tall against the 54 px target. A re-roll at about `size: 60` would be needed, since pixel art isn't resized.
- **Do the arms and gun hold together? Not shown. The cheap routes failed, and the proper routes are untested.**
  - Both 1-generation pixflux img2img tries failed: no gloves, and in one case no gun.
  - Equipment (7 per gun, plus an unpriced `dress_animation` for each animation), a character state (10) and Pro Flash (5 a try) were priced but not run.
  - The free pinned composite shows the hands-free body takes a rotating rifle well.
- **Same character across frames and directions? Yes, mostly.**
  - All 8 rotations are clearly one diver, and east matches north-east.
  - In the run the identity holds, but the limbs get mushy: a floating fist in frames 4–5, and a tucked leg that lifts the feet off the ground line in frame 3.
- **Cost of a full set** (template animation is 1 per direction at 80 px):
  - Body: 2.
  - 8 directions × idle, run, dash, hit (`breathing-idle`, `running-6-frames`, `running-slide`, `taking-punch`): 32.
  - That is about **34 without re-rolls, roughly 45–50 with them**.
  - Gun overlays: 4 guns × 5 (Pro Flash, one sprite each since the code rotates it) is about 20, plus re-rolls, and unproven.
  - **Total about 55–70.**
  - Only what the game shows (east, mirrored): 2 + 4 = **6**.
  - East, north-east and south-east: 2 + 3×4 = **14**.
  - The trial has 8 left, so the full set needs a paid tier.

## Round 2 (2026-12-05): space-marine redesign

Mathew: the diver reads as a scuba diver; he wants a space marine. Two v3 characters at `size: 60` (2 generations each, 4 in all; the trial has 4 left), padded with no resizing onto 80×80 with the feet on y=71.

- **A, heavy power armour** (`8a397921-8b1e-45bd-905f-253b162e71f1`): `raw/marine_a/`, `raw/marine_a_rotations_80.png`.
- **B, sleek power armour** (`b54aa843-b4b5-4cec-a591-eddfb53d3b9f`): `raw/marine_b/`, `raw/marine_b_rotations_80.png`.

Showcases (current diver, scuba test, then the 8 directions):
- `showcase_marine_rotations_{1x,4x}.png`: row A, then row B.
- `showcase_marine_east_{1x,4x}.png`: current diver; A east; A with the rifle pinned on; B east; B with the rifle pinned on.

| Sprite | Colours | Mint % | Lone px % | Interior black % | Height px | Feet y |
| --- | --- | --- | --- | --- | --- | --- |
| live `diver_e_idle` | 79 | 16 | 28 | 27 | 58 | 69 |
| scuba test, east | 64 | 22 | 32 | 13 | 73 | 76 |
| marine A, 8 directions avg | 63 | 9 | 37 | 20 | 57 | 71 |
| marine B, 8 directions avg | 48 | 19 | 24 | 20 | 58 | 71 |

**Recommendation (provisional): B.** It borrows Halo's Spartan read, where one big visor carries the face at small sizes.
- **For B:**
  - The wide orange visor reads at phone size.
  - It is the right size (58 px tall, close to the 54 px target).
  - It has the fewest colours (48) and the fewest lone pixels (24%). This is the first PixelLab output under the live sheet on speckle.
  - All 8 directions are one character.
- **Against B:**
  - The mint is a sage green, not `#7CF5D0`, so it needs the palette snap.
  - The back pack came out grey rather than lavender, so the accent channel is missing.
- **A:** it has Warhammer-style pauldrons, but the visor is a small slit, the side view is muddy, and it has more speckle (37%). Mint is only 9%, because its plates are darker.
- Neither version has a forward gun hand, so a rotating gun overlay at chest height still fits.

## Round 3 (2026-12-05): audit, a new prompt, two drafts

### Audit of round 2 (it should have come with round 2)

Both marines miss the target, which is the October chibi trooper (`hero/hero_menu_pose_rifle.png`, `hero/diver_side_idle.png`):

| Problem | Marines A and B | Target |
| --- | --- | --- |
| Build | a hulk, 35 px wide | slim, 28 px wide |
| Helmet | about ¼ of the height | about ⅓ of the height |
| Arms | reach the knees, with huge fists | short, small hands |
| Gun | not held; no hands near a gun | rifle held in both hands at chest height |
| Back pack | A: a lavender blob; B: a grey balloon | small lavender tank |
| Mint | sage | `#7CF5D0` |
| Shading (A) | noisy | clean |

My pasted-rifle "preview" hid all of this: a 56 px rifle pasted over the hips is not a held gun. Round 2's "recommend B" was wrong.

### The new prompt

The prompt is now written from the October menu pose, with:
- explicit proportions: helmet ⅓ of the height, slim body, short legs, small hands;
- the grip described: front hand on the foregrip, back hand on the grip, chest height;
- the 17-colour palette forced through `color_image` (`raw/round3/palette17.png`).

### Drafts (`create_image_pixflux`, 1 generation each, so 2 left on the trial)

| Sprite | Colours | Mint % | Lone px % | Interior black % | Height px | Feet y |
| --- | --- | --- | --- | --- | --- | --- |
| October chibi `diver_side_idle` frame 0 | 12 | 34 | 21 | 9 | 54 | 71 |
| draft 1, text and forced palette | 16 | 11 | 17 | 17 | 71 | 74 |
| draft 2, img2img from October frame 0 | 15 | 31 | 12 | 11 | 54 | 71 |

`showcase_round3_{1x,4x}.png` shows, left to right: current diver, October chibi, marine B, draft 1, draft 2.

- **Draft 1** (`raw/round3/draft1_text_palette.png`):
  - The proportions are right: a big helmet, a wide orange visor and short legs.
  - The armour came out metal grey with mint flecks, and it's noisy.
  - It's 71 px tall.
  - The rifle is a small smudge at the hip.
  - **Not usable.**
- **Draft 2** (`raw/round3/draft2_from_october.png`):
  - It's the right character at the right size, on palette, with the fewest specks so far (12%).
  - The chest plate is cleaner, and it has a real back tank.
  - **But** the rifle is still a dark lump at the hip, not held at the chest. The rebreather got darker and muddier. It's barely more finished than the October frame it started from.
- **What this shows:** PixelLab can hold the October chibi's look when it starts from that frame. It doesn't draw a readable rifle held in two hands at this size. The gun and hands should stay a separate overlay drawn on the existing rifle sprite.

### Round 3b: overlay plan, and "the head is gigantic"

Mathew chose the overlay plan, with the body from PixelLab and the gun and hands as a separate layer. He also said the head is far too big.

- **Draft 3** (`raw/round3/draft3_smaller_head.png`, pixflux img2img from draft 2, keep strength 90, palette forced, 1 generation):
  - Good: the gun is gone and the arms hang at the sides with empty hands, which is what the overlay plan needs.
  - Cleanest numbers so far: 17 colours, 29% mint, 12% lone pixels, 7% interior black, 56 px tall, feet on y=72.
  - **Failed on the head:** the helmet is the same size as before, still about 40% of the height. Img2img keeps the source's proportions, and the text-only draft 1 made the head even bigger.
  - The pose also turned towards a three-quarter front view.
  - Showcase: `showcase_round3b_{1x,4x}.png` (current diver, October chibi, draft 2, draft 3).
- **Gloves on the rifle:** not made. PixelLab's inpainting, which keeps the rifle's pixels and adds only the hands, costs 10 generations (`inpaint_image`) or 5 (`inpaint_image_pro_flash`). The trial has 1 left. By Mathew's rule the gloves shouldn't be hand-pixelled by Claude either.

### Round 3c: last trial generation on a smaller head

- **Draft 4** (`raw/round3/draft4_small_head.png`): pixflux img2img from marine B east (`raw/round3/init_marine_b_east.png`), keep strength 60 so only the outline carries over, slim-trooper prompt, palette forced, 1 generation.
  - **Good:**
    - The head is finally small, about a quarter of the height.
    - It's a slim, upright space trooper with a wide orange visor and small gloved hands at the sides.
    - It has the most "space marine" silhouette so far.
  - **Bad:**
    - It faces **left**, not right. Mirroring the whole sprite would fix that, and the game mirrors the diver anyway.
    - Orange visor colour leaks onto the helmet top, an elbow and both knees, so the visor channel is used outside its zone.
    - The back tank is grey, not lavender.
    - It's 68 px tall, against the 54 px target.
    - It has heavy white highlights and 19% interior black.
  - Numbers: 14 colours, 21% mint, 15% lone pixels.
  - Showcase: `showcase_round3c_{1x,4x}.png` (current diver, October chibi, draft 3, marine B east, draft 4).
- The trial is now used up. The account's daily bonus refills by 5 generations a night, up to 20.

## Round 4: Gemini sheet 5, cleaned into frames (2026-12-05)

Mathew picked Gemini's style (chibi marine, purple respirator, red-orange visor, our rifle held in both hands) and asked for the small extras from sheet 4 (helmet earpiece, antenna, shoulder stripes, thigh pouch) on every frame. Gemini kept dropping them on some frames, so the cleanup copies them across.

Source: `gemini/sheet5_raw.jpeg` (2528×1696, downloaded with Mathew's OK). Pipeline, all scripts in `gemini/`:
1. `split_sheet5.py`: cuts the 4 idle and 5 run frames apart. Gun barrels touch the next frame, so thin parts go to the frame on their left.
2. `transplant_sheet5.py`: copies idle frame 2's antenna and earpiece onto every other frame, lined up on the visor.
3. `pixelate_sheet5.py <cell> <tag>`: snaps to a pixel grid with one shared 32-colour palette, strips the JPEG magenta fringe and loose specks. Cell 8.8 is Gemini's own grid (`native`, 76 px tall); cell 11.5 gives `game` (58 px, the live diver's height).
4. `compose_sheet5.py`: 80×80 strips with feet on y=71 and the visor at a fixed x so the head doesn't jitter, 4x GIFs, showcases.

Outputs in `gemini/sheet5/`:
- `marine_e_idle_game.png` (4 frames) and `marine_e_run_game.png` (5 frames), 80×80, feet on y=71, plus `_4x.gif` previews.
- `_native` versions in 96×96 frames (too tall for 80×80 with feet on 71).
- `showcase_sheet5_{1x,4x}.png`: live `diver_e_idle`, game idle, game run, native idle, native run.

| Sprite | Colours | Mint % | Lone px % | Interior black % | Height px |
| --- | --- | --- | --- | --- | --- |
| live `diver_e_idle` | 79 | 16 | 28 | 27 | 58 |
| marine idle (game) | 29 | 40 | 16 | 0 | 58 |
| marine run (game) | 29 | 42 | 15 | 0 | 58 |

Audit:
- **Good:** every frame now has the earpiece, antenna, shoulder stripes and thigh pouch. Clean shapes, few lone pixels, same height as the live diver. The run has real leg movement.
- **Weak:**
  - The outline is a dark navy close to the floor colour, so the silhouette is softer than the live diver's on `#15133A`.
  - At game size (58 px) the antenna and stripes shrink to 1–2 pixels.
  - The run has 5 frames, not 6.
  - The gun is baked into the frames. The game draws the gun as a separate sprite at the grip slot, so using these in game means either drawing the rifle out of the frames or changing how the hero draws its gun.
  - Not on the 17-colour channel palette (Mathew relaxed that rule for this test), so suit recolours won't work on it yet.

**Mathew's verdict on round 4 (2026-12-05): rejected.** The legs move oddly, and details and gun parts slide and change between frames. The details were present on every frame but didn't hold still. Back to the live diver.

## Round 5: the live diver holding the rifle (draft, idle frame 0 only)

Folder: `gun_hold/`. The game uses the east sheets for every aim and rotates only the gun (`DIR_FALLBACK`, `drawWeapon`), so arms painted into the body would only line up at aim 0°. This follows step 5 of `docs/2026-11-22-diver-cleanup-pass.md`:
- `glove_f0.py` → `diver_e_idle_f0_glove.png`: the raised pointing hand is removed, and there's a closed glove at the grip point (58, 42) built from the sprite's own colours.
- `gloved_rifle.py` → `plasma_rifle_gloved.png`: a copy of the plasma rifle with a glove on the pistol grip and one on the handguard. The gun is drawn over the body and rotates with the aim, so the hands stay on it at every angle, the way Enter the Gungeon's floating hands do.
- `preview.py` → `showcase_f0_{1x,4x}.png` and `showcase_f0_zoom6x.png`. Rows: live sprite with the live gun / glove body with the live gun / glove body with the gloved gun. Columns: aim −35°, 0°, +35°, facing left. The mock uses the game's grip clamp (y 42) and gun scale (0.698).

Not done: the other 3 idle frames, the run, dash and hit sheets, gloves for the other guns, and the manifest grip slots. Using the gloved gun in the game needs a renderer or asset change, which is out of this folder's scope.

**Round 5 follow-up (Mathew 2026-12-05): gloves on the gun.** Applied to all frames in `gun_hold/diver_e_{idle,run}_glove.png` (`glove_all.py`; run frames 0–1 keep their own forearm). Mathew's verdict: with no arms, the gun floats too far in front of him. He also finds the diver's colours splotchy and clashing.

## Round 6: arms and the 17-colour palette (mock, `gun_hold/`)
- `palette17.py`: cleanup-plan step 1, mapping whole colours only. Colours go to the channel palette by part family, and the grey-teal trim goes onto the mint ramp. Result: `diver_e_{idle,run}_p17.png`. Colours drop from 79 to 16 and lone pixels from 28% to 19%; interior black stays at 26%. He reads more unified but still speckled, because the speckle is pixel structure (the later hand-cleanup steps), not palette.
- `arms.py`: the grip pulled in from x 58 to x 52. Two code-drawn lavender sleeves run from the shoulders to mint fists on the pistol grip and handguard; the far arm goes behind the gun, the near arm in front. They are drawn crisp at art resolution, so they follow any aim. Outputs: `arms_{idle,run}_4x.gif` (aims −30°, 0°, +30°), `arms_idle_frame0_4x.png`, `arms_vs_live_zoom6x.png`.
- In game this would need: a grip slot at x 52 (manifest), and the arm and fist drawing in `drawWeapon` (`src/render/hero.js`). Neither change is made here.

## Round 7: speckle cleanup, bobbing gun, bent elbows (mock, `gun_hold/`)
- `despeckle.py` on the 17-colour sheets produces `diver_e_{idle,run}_clean.png`. Each frame gets the same rules:
  - a lone pixel takes the colour that at least 3 of its 8 neighbours share (visor, glint and warning-light colours are left alone);
  - a black speck inside the body becomes the darkest shade of the part around it, while the silhouette and solid black areas (respirator, part gaps) stay black.
  - Numbers (idle / run): 16 colours, lone pixels 11% (live 28%), interior black 21% / 20% (live 27%).
  - The first try turned every inside black pixel to the darkest shade, which muddied the face, so it was dropped. `clean_compare_6x.png` shows live / palette-only / cleaned.
  - This is a rule-based pass, not the by-eye pixel edit the cleanup plan asks for. Treat it as a guide for that pass.
- Mathew's notes on round 6: the gun stays still while the body bobs, and the elbows look wrong. `arms.py` now moves the grip, shoulders and fists with each frame's bob (top-of-helmet offset: idle 0, 1, 1, 0; run 0, −1, −2, −2, −1), and each arm bends with the elbow below the shoulder-to-fist line. The game currently clamps the grip to y 42 (`GRIP_TORSO`), so matching this in game means the grip follows the frame's bob.

## Round 8: arms on every gun (mock, `gun_hold/`)
Mathew approved round 7 and asked for the pistol, shotgun and sniper too. `arms.py` now has a `GUNS` table. For each gun it holds the game's draw scale (from `drawWeapon`: pistol 0.464, rifle 0.698, shotgun 0.607, sniper 0.658), the sprite's anchor, and where the two fists sit in the sprite's own pixels:

| Gun | Rear fist (grip) | Front fist |
| --- | --- | --- |
| plasma rifle | 14, 15 | 38, 14 (handguard) |
| plasma pistol | 10, 22 | 34, 21 (under-rail) |
| trench shotgun | 14, 16 | 38, 16 (pump) |
| bolt sniper | 15, 15 | 36, 13 (handguard) |

Outputs: `guns_{idle,run}_3x.gif` (rows: rifle, pistol, shotgun, sniper; columns: aim −30°, 0°, +30°; the gun and arms bob with the body), `guns_idle_frame0_3x.png`, `guns_level_zoom5x.png`. The dart gun has no sprite and isn't covered.

## Round 9: a visible rear arm
Mathew: fix the rear arm first. The near arm ran almost straight down over the torso, and its lavender sleeve blended into the lavender suit. Now the shoulder is higher (y 34), the arm bends in an L (elbow low and slightly back, then the forearm forward to the grip), and the sleeve is mint (`REAR` in `arms.py`; `lav` and `dark` are kept for comparison). The far arm stays lavender behind the gun. The GIFs and zoom are rebuilt.

## Round 10: in the game (2026-12-05)
Mathew said to push and deploy. What shipped:
- `assets/hero/diver_e_{idle,run}.png` are the glove + 17-colour + despeckle sheets. `diver_e_{dash,hit}.png` got the 17-colour + despeckle pass only (no hand edit; they're 0.2 s flashes and draw no arms).
- In the manifest, `hero/diver_e_{idle,run}` have `"hold": true` and grip slots at x 52, y 42 + bob.
- `src/render/hero.js`:
  - `gripAnchor` skips the `GRIP_TORSO` clamp on hold sheets, so the gun rides the bob.
  - `drawWeapon` draws the arms (`holdPoints`, `HOLD_FISTS`): the far arm in lavender behind the gun, then the near arm and fists in the worn suit's colours (`wornRamp()` in `assets.js`) in front. They follow aim, mirroring and recoil.
- Only the east sheets hold. The `n` and `s` sheets (aiming straight up or down) draw the gun as before.
- `tests/hero-hold.test.js` covers the geometry and the manifest.
- Not committed: the 6.7 MB of full-res Gemini crops (`gemini/sheet5/*_full.png`). `split_sheet5.py` remakes them from `sheet5_raw.jpeg`.
