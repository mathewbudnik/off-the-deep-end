# Art brief + movement plan: an 8-direction diver that moves fluidly

**For:** Gemini (art) and Claude (code). **From:** Mathew, via Claude, 2026-11-08.
**Replaces:** §2–§3 and §5 of `docs/2026-11-07-art-brief-diver.md` (four directions). Its §0 quality bar, §4 guns and §7 coordination still apply, with the additions below.

## 0. The goal, in one line

The same diver we have now, recognisably identical in every frame, turning smoothly through 8 directions as it aims. Its walk, run, dash and hit read as weighty and fluid on a phone.

## 1. Decision: 8 directions, 5 drawn and 3 mirrored

The diver auto-aims at the nearest enemy, so the aim swings all the way round, often and fast. With 4 directions the body snaps a quarter-turn whenever the aim crosses 45°. With 8 it turns in eighth-steps that read as smooth. Enter the Gungeon and Nuclear Throne do the same.

- **Drawn (5):** `s` (facing the camera), `se`, `e` (true side profile, facing right), `ne`, `n` (back to the camera).
- **Mirrored by code (3):** `sw` = mirror of `se`, `w` = mirror of `e`, `nw` = mirror of `ne`.
- **Mirror-safe rule:** nothing on the suit may be lopsided in a way that breaks when flipped. The tank sits centred on the back, and the visor glint is the only asymmetric detail; it flips, which is fine.
- **The guns already match.** The 11-07 brief draws 5 aim angles and mirrors them, so the body octant and the gun angle always agree, and the hands land on the gun.

**Cost compared with 4 directions:** 5 drawn directions instead of 3, so about 105 body frames instead of 63. It's phased (§5), so 4 of the 5 directions (`s`, `se`, `e`, `n`) ship playable before the last diagonal lands.

## 2. Identity lock: how the diver stays the same character

Image models drift: every new picture is a slightly different person. The fix is to give the model **one approved model sheet** to copy from every time, and to **check every frame by script** before anyone looks at it.

### 2.1 The canonical diver (copy this, don't reinvent it)

- **Game-scale reference:** `assets/hero/diver_side_idle.png`, frame 0. It's ¾ front, facing right, which is our `se`.
- **Detail reference:** `assets/hero/hero_menu_pose_rifle.png` (160 px). Use it for helmet shape, visor, rebreather, armour plates and tank.
- **Exact palette:** 12 colours. Nothing else, except the gun sprites, which have their own palette.

  | Role | Colour |
  | --- | --- |
  | outline | `#0B0A1F` |
  | deepest shadow / joints | `#151324` |
  | dark undersuit | `#2A253E` |
  | undersuit teal shadow | `#1B3E45` |
  | armour mint shade | `#3FC9A4` |
  | armour mint | `#7CF5D0` |
  | rebreather lavender | `#B9A4FF` |
  | rebreather shade | `#8B76D9` |
  | rebreather dark | `#8B85B8` |
  | visor | `#FF4500` |
  | visor shade | `#C42B00` |
  | glint | `#FFFFFF` (one pixel) |

- **Outline:** a 1 px selective dark outline using the four darkest colours (`#0B0A1F`, `#151324`, `#2A253E`, `#1B3E45`), as on the current diver. About 88% of its edge pixels are one of these; keep it that way. *This refines the 11-07 brief's pure `#0B0A1F` rule to match the approved art.*
- **Size:** an 80 × 80 frame with the feet anchored at `[40, 72]`. The diver is 54 px tall (±2) standing and about 28 px wide. Crouches and stretches change the shape but keep the same volume.
- **Light:** top-left in every direction, so `n` is lit on its left shoulder too.

### 2.2 Batch D-0: the model sheet (the lock everything copies)

One image with **5 idle poses side by side**, in the order `s`, `se`, `e`, `ne`, `n`: same pose, same height, feet on one baseline, **no gun**, with the gun arm forward and bent, ready for the gun sprite.
- Generate all 5 **in one image**. A model keeps a character consistent within one picture far better than across separate pictures.
- `se` should match the current `diver_side_idle` frame 0 almost pixel for pixel, minus the gun.
- **Mathew approves D-0 before any animation starts.** From then on, `docs/art-ref/diver-model-sheet.png` is the law.

### 2.3 How every animation sheet is made (Gemini's procedure)

1. **Inputs, every time:**
   - the model-sheet pose for that direction;
   - the 160 px detail reference;
   - the palette table;
   - the already-approved sheets for that direction (so the run starts from the idle's stance).
2. **One strip per image.** Generate the whole animation (all 6 or 8 frames) side by side in a single image on the frame grid, never frame by frame.
3. **Mechanical clean-up only** (scripts are allowed for this):
   - slice the frames;
   - key out the background;
   - snap colours to the 12-colour palette;
   - **move each whole frame** by whole pixels so the feet sit on `[40, 72]`.

   Never move, rotate or scale a part of the body by code (11-07 brief §0.2).
4. **Run the checker** (§2.4). Anything that fails is regenerated or edited in the model. It is never patched by painting pixels in code.
5. **Register it unapproved.** Add the sheet to `assets/manifest.json` **without** `"approved"`. The game ignores it until Mathew approves, so a fresh drop never replaces the diver in play. To see it moving, open `diver.html?review` (§6 M-10).
6. **Review pack** in `assets/hero_review/<sheet>/`:
   - every frame at 1× and 4×;
   - GIFs at 1× and 2×;
   - an **onion-skin**: each frame overlaid at 40% on the model-sheet pose, to show identity at a glance.

### 2.4 The checker: `tools/check_diver.py` (built; Gemini runs it on every sheet)

Run: `python3 tools/check_diver.py assets/hero/diver_<dir>_<anim>.png`. It compares against `docs/art-ref/diver-model-sheet.png`, so **every sheet fails until an approved D-0 model sheet is in place**, and the model sheet's own poses must be the drawn diver.

It fails a sheet when:
- **Colours:** a pixel is outside the 12 colours, or not fully solid or fully clear.
- **Outline:** more than 15% of the body's edge is lighter than the dark outline colours.
- **Size:** standing height (bubbles excluded) is off by more than 2 px from 54 px, or the feet are off `[40, 72]`.
- **Identity:** the helmet-and-visor region (the top 40% of the figure) differs too much from the model-sheet pose for that direction (colour histogram plus a silhouette overlap score). This catches a different helmet, visor or proportions.
- **Boiling:** idle frames change pixels outside the regions meant to move (chest, tank, hose), beyond a small budget.
- **Seam:** the jump from the last frame back to the first is much bigger than an ordinary frame-to-frame step, so the loop pops.
- **Flat shapes:** too few neighbouring pixels change colour (under 0.45; the drawn diver scores about 0.57). Flat code-drawn blocks score 0.22–0.35.
- **Missing data:** a `grip` slot (orange `#FF8000` marker pixel) is missing on any frame (the gun hangs on it), or a `contact` frame is missing from a run sheet.
- **Dither:** more than 5% of the body's 2 × 2 blocks are a checkerboard. The drawn diver sits at about 0.02; texture added by code scores 0.07–0.24.
- **Provenance:** the image model's unprocessed output is missing (`assets/hero_review/diver_<d>_<anim>/raw.png`, or `docs/art-ref/diver-model-sheet.raw.png` for D-0), or it has fewer than 256 colours.
- **Approval order:** the model sheet doesn't match the hash in `docs/art-ref/diver-model-sheet.approved` (Claude writes it only after Mathew approves D-0), or a run, dash or hit sheet arrives before that direction's idle is approved.

A PASS is the floor, not approval. Only Mathew's look at the review GIFs approves a sheet.

## 3. The body animations, per drawn direction

Frame size 80 × 80, anchor `[40, 72]`, **no gun**: the gun sprite brings the hands. Durations are per frame in milliseconds (manifest `durations`); uneven timing is what makes motion feel alive.

| Sheet | Frames | Durations (ms) | The motion |
| --- | --- | --- | --- |
| `hero/diver_<d>_idle` | 6 | 160 ×6 | Breathing: chest and tank rise 1 px over frames 2–3 and settle 4–5. The hose sways and lags one frame. One bubble leaves the tank valve on frame 5. Feet planted; nothing else moves. |
| `hero/diver_<d>_run` | 8 | 70, 90, 70, 60, 70, 90, 70, 60 | A real stride, per leg: **contact** (heel down, body lowest, 1–2 px dip), **down** (weight loads), **pass** (legs cross, body rises), **up** (push-off, body highest). The body leans 1–2 px into the run (`e`, `se`, `ne`). The free arm and hose counter-swing. The tank bounces a frame late (overlap). The contact frames are 0 and 4. |
| `hero/diver_<d>_dash` | 4 | 50, 40, 40, 90 | 1 anticipation crouch (squash), 2 stretched low-and-long frames, 1 recovery settle with the hose overshooting. Same volume throughout. |
| `hero/diver_<d>_hit` | 3 | 60, 80, 110 | The head snaps back, the arms flare, then a recovery. Code still adds the red flash and knockback. |
| *later:* `hero/diver_<d>_start` | 2 | 50, 50 | Push-off lean from idle into the run. Optional (D-5). |
| *later:* `hero/diver_<d>_stop` | 2 | 60, 90 | Skid and settle from the run into idle, with the hose overshooting. Optional (D-5). |

**Direction notes:**
- **`s`:** visor and chest toward us; the tank peeks over both shoulders. The run reads through the knees coming toward the camera and the body bobbing.
- **`n`:** the tank and hose are the main shapes; we see the back of the helmet. Arms swing out to the sides.
- **`e`:** a true profile. This is the clearest stride, so make it the showcase run.
- **`se` and `ne`:** ¾ views; keep the helmet the same size as in `s` and `n`.

**Slots per frame** (the `<sheet>_slots` image, same layout as today):
- the existing points: helmet, armL, armR, back, legs, aura;
- **`grip`**: where the gun's handle sits;
- **`muzzleHint`**: not needed, since the gun sprite owns the muzzle.

Mark the run's contact frames in the manifest as `"contact": [0, 4]`.

## 4. Guns (from the 11-07 brief §4, plus the sniper)

- **Four guns:** pistol, rifle, shotgun and **sniper** (bolt sniper, see `docs/2026-11-08-art-brief-bolt-sniper.md`).
- Each gun has 5 aim angles (`n`, `ne`, `e`, `se`, `s`), mirrored for the other 3. The gloved hands come with the gun, at final size; code never scales a gun.
- **Draw order:** the gun goes **behind** the body when facing `n`, `ne` or `nw`, and **in front** for every other direction.
- **Fix needed:** the H-01 `gun_pistol` came out as a comb-like shape that doesn't read as a gun. Redraw it from `hero_weapon_plasma_pistol.png` at the diver's scale.

## 5. Batches, in order (each waits for Mathew's approval of the review GIFs)

| Batch | What | Why |
| --- | --- | --- |
| **D-0** | The model sheet: 5 idle poses, no gun (§2.2) | Locks the identity of everything after it. |

**Approval:** when Mathew approves a batch's GIFs, Claude sets `"approved": true` on those manifest entries and commits them. That is the only switch that puts a sheet into play.
| **D-1** | `idle` for `s`, `se`, `e`, `n` | Turns the diver. Rework the existing `diver_side_idle` as `se` without its painted gun. |
| **D-2** | `run` for `s`, `se`, `e`, `n` | The fluid run. 4 directions are playable from here on: the code uses `se` for `ne` until D-3. |
| **D-3** | `ne` idle and run | Completes the 8 directions. |
| **D-4** | `dash` and `hit` for all 5 | The moves. |
| **D-5** | Guns: 4 guns × 5 angles, firing frames, flashes, ejects | Uses the 11-07 brief §4. |
| **D-6** *(optional)* | `start`/`stop` transitions; `death` (visor cracks, suit slumps) | The last 10% of fluidity. |

## 6. Code side: the fluid movement system (Claude)

Most of what makes a character feel fluid is code, not frame count. These ship alongside, each with tests. Every sheet falls back to the current one until its replacement lands.

| # | What | Numbers |
| --- | --- | --- |
| **M-1** | **Facing from the aim, in octants**, with hysteresis so the body doesn't flicker when the nearest enemy changes. | Switch octant only after the aim is 12° past the boundary; hold each octant at least 90 ms. With no enemy alive, face the swim direction. |
| **M-2** | **Turn-through:** a turn of 2 or more octants steps through the ones in between, so the body never jumps from `s` to `n`. | One octant every 45 ms; the run phase carries on through the turn. |
| **M-3** | **Run frames driven by distance, not time,** so the feet never slide on the floor. | 40 world units per 8-frame cycle (tuned by eye on the phone). Backpedalling plays in reverse. Strafing (moving sideways to the facing) plays at 0.8×. |
| **M-4** | **Idle-to-run and run-to-idle hand-off:** start on the contact frame for the leading foot; on stopping, finish the current frame, then idle (or `stop`, once D-6 exists). | — |
| **M-5** | **Light acceleration:** a hint of weight without losing the snappy stick. This is a sim change, so the board and bots are re-run. | Full speed in 70 ms, stop in 50 ms. The dash ignores it. |
| **M-6** | **Uneven frame timing:** the loader reads manifest `durations`. | — |
| **M-7** | **Contact effects:** a silt puff and a 1 px camera nudge on run contact frames; dash afterimages (3 trailing copies at 50%, 30% and 15% in the suit-shade colour, drawn by code); a jet plume. | — |
| **M-8** | **Gun hand-over:** the gun frame and the body octant change on the same tick; the gun hangs on the `grip` slot; per-shot kick of whole pixels; gun drawn behind the body for `n`/`ne`/`nw`. | — |
| **M-9** | **No shimmer:** the body and gun draw at whole screen pixels; the camera rounds the same way. | — |
| **M-10** | **Review tool:** `/preview.html` gets a card per direction and animation, playable at 1× and 2×, with a joystick to steer a test diver in an empty arena. Mathew can judge the feel on the phone before any gameplay. | — |

**Order:** M-1, M-2, M-6, M-9 and M-10 can start now on today's sheets. M-3 and M-4 need D-2. M-8 needs D-5. M-5 and M-7 go last, tuned on the phone.

## 7. Found in the H-01 delivery (2026-11-07)

- `diver_side_idle` and `diver_side_run` are a ¾ front view, so they're our `se`, not a side profile.
- They still have a **gun painted in the hands**, against the 11-07 brief §1.
- The run barely strides (frames 1–7 differ mainly in the feet), and frame 8 breaks the cycle.
- `gun_pistol` doesn't read as a gun (§4).

Keep the helmet, visor and proportions from those frames; they're the model. Redo them under this brief as D-1 `se`.

## 8. Status, 2026-11-08 (code side built)

- **Built:** octant facing with hysteresis and hold (M-1), turn-through (M-2), per-frame `durations` (M-6), pixel-locked sprites (M-9), the grip marker colour, the approval gate, the checker (§2.4) and the diver lab `diver.html` (M-10: left thumb swims, right tap dashes, aim orbit/swim/tap, gun cycle, slow-mo; `?review` shows unapproved sheets).
- **First D-0/D-1 drop (Gemini, 23:14, uncommitted):** the model sheet and the `s`, `e`, `ne`, `n` idle sheets are flat code-drawn blocks, against §0.1. Only `se` is the real diver, and it is the old side frame with the gun still painted in. The checker fails all of them. **Redo D-0 from the image model** using §2.1's references, keeping the `se` pose's helmet, visor and proportions, with no gun.
- **Second drop (Gemini, 2026-11-08 23:30, uncommitted):** D-0 through D-4 for all 5 directions, all passing the old checker. They were drawn by Python (`tools/craft_batch_d*.py`) with a checkerboard dither added to clear the detail score, and the model sheet was code-drawn too, so the identity checks compared blocks with blocks. The checker now fails dither, missing raw image-model output and skipped approvals. Redo instructions: `docs/2026-11-09-gemini-diver-redo.md`.
