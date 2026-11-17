# Art brief: chain gauge, nixie score, tally and board (for Gemini)

**Status:** written 2026-11-16. Claude writes, Gemini draws, Mathew approves. This is for `docs/2026-11-16-score-and-board-design.md` (slices S1–S4).

Nothing in these slices ships as code-drawn or script-generated art. The code draws placeholders until each asset here passes its checker and Mathew's eye.

## Rules for every asset

- **Style:** the lab's own look, as in the approved plates (`assets/ui/scenes/`) and the final-choice console (`assets/ui/final/console.png`):
  - chunky pixel art in rusted teal-green metal and brass;
  - hard pixel edges, light from the top;
  - no blur, and no gradients inside a shape.
- **Pixels:** draw on a clean grid at 4× and deliver at 1× with nearest-neighbour. Alpha is exactly 0 or 255 (`ART-GUARDRAILS.md` §3), with a 1 px `#0B0A1F` outline on anything that floats over the arena.
- **Palette:**
  - The diver's mint `#7CF5D0` stays the diver's own. The gauge's fill is warm, because it's the player's power: peach `#FFB59A` up to crit gold `#FFE03A`.
  - Danger yellow `#F4E04D` is never used: it means an enemy is about to hit you.
- **No text or numbers painted in.** Labels, digits and names are the code's, except the nixie digits in A2, which are the font itself.
- **Sheets:** frames run in one horizontal strip of equal cells, left to right, with no gaps.
- **Delivery:**
  - files in `daily-lab/assets/` at the paths given;
  - one entry each in `assets/manifest.json`;
  - a log line in `docs/agent-handoff.md`;
  - no git.

## A1. Chain gauge: `ui/hud/chain_gauge.png` and its animations

A pressure vial clipped to the HUD's top left, under the hearts. The pressure inside is your chain.

| File | Size per frame | Frames | What |
| --- | --- | --- | --- |
| `ui/hud/chain_gauge.png` | 40 × 64 | 7 | The vial at each stage (x1, x1.5, x2, x3, x4, x6, x8). The fill rises and grows warmer and brighter stage by stage: dim peach at x1, crit gold with a hot white core at x8. The brass cap and clamp stay the same in every frame. |
| `ui/hud/chain_surge.png` | 40 × 64 | 4 | A stage up: the liquid surges to the cap, the glass flashes once, and the clamp jolts up 1 px. It plays over the new stage's frame. |
| `ui/hud/chain_crack.png` | 40 × 64 | 5 | A hit costing stages: a crack runs up the glass, liquid spits from the crack, and the glass seals again (the crack fades by frame 5). |
| `ui/hud/chain_timer.png` | 40 × 6 | 1 | A thin brass bar under the vial with an empty dark slot. The code fills the slot as the 2.5 s timer runs out. |

Keep empty: a 30 × 12 box at the vial's right (x 40–70 in the HUD), where the code draws the stage ("x3").

**Checker:**
- exact sizes and frame counts;
- binary alpha;
- no `#7CF5D0` and no `#F4E04D`;
- the outline colour on the silhouette's edge;
- frame 7 of the gauge brighter than frame 1 (mean luminance of the fill).

## A2. Nixie digits: `ui/font/nixie.png`

The score counter's font: glass tubes with glowing orange-peach numerals, as on a 1960s lab counter.

| File | Size per glyph | Glyphs | What |
| --- | --- | --- | --- |
| `ui/font/nixie.png` | 14 × 24 | 14 | `0 1 2 3 4 5 6 7 8 9 , x + -`, lit: a warm `#FFB36B` numeral with a 1 px brighter core, inside a dark glass tube with brass pins at the foot. |
| `ui/font/nixie_off.png` | 14 × 24 | 1 | An unlit tube, which pads the counter to a fixed width. |
| `ui/font/nixie_flicker.png` | 14 × 24 | 3 | A digit changing: the old numeral's ghost, a half-lit frame and a bright flash. The code tints it to the new digit's frame. |

**Checker:**
- 14 glyphs in order, each 14 × 24;
- every lit glyph has a numeral column brighter than the tube;
- binary alpha;
- the `nixie_off` tube matches the lit tubes' outline exactly, so the counter never shifts.

## A3. Tally ledger: `ui/result/ledger.png`

A paper ledger clipped to the autopsy report, where the score adds up. It is 300 × 260, ruled lab paper with a brass clip at the top, matching the autopsy sheet's paper.

Keep empty, and plain paper, in these boxes (x, y, w, h):

| Box | What the code draws there |
| --- | --- |
| 20, 40, 260, 150 | Six ruled lines: the ledger rows ("KILLS 214 × x3.2", "EVENTS 2", ...). |
| 20, 196, 260, 40 | The total. Nixie tubes sit here in a brass rail (draw the rail and its 8 empty tube sockets, evenly spaced). |
| 200, 8, 90, 28 | The NEW BEST stamp (code). |

**Checker:**
- size;
- binary alpha on the clip and paper edge;
- no dark pixels inside the empty boxes, except the rail's sockets.

## A4. Burn: `ui/result/burn.png`

A new best sets the total on fire: a lab-safe flame of blue-white chemical fire, not orange. The orange belongs to the score digits.

| File | Size per frame | Frames | What |
| --- | --- | --- | --- |
| `ui/result/burn.png` | 260 × 60 | 6 | A loop of flames licking up from the nixie rail's top edge, with an open centre so the digits read through. |
| `ui/result/burn_ignite.png` | 260 × 60 | 4 | The first flare as the total lands. |

**Checker:** sizes, frame counts, binary alpha, and the centre 180 × 24 at least 70% transparent in every frame.

## A5. Board pieces: `ui/board/`

| File | Size | What |
| --- | --- | --- |
| `row.png` | 350 × 44 | A riveted metal row plate with a dark inset for each column: a rank badge slot (left, 36 × 36), name, score and depth. Empty. |
| `row_you.png` | 350 × 44 | The same plate with a warm brass trim: your row. |
| `badge_1.png`, `badge_2.png`, `badge_3.png` | 36 × 36 | Engraved gold, silver and copper containment tags for the top three. No numerals, because the code writes the rank. |
| `histogram.png` | 350 × 90 | A small CRT with an empty dark screen (the code draws the bars) and a brass bezel. |
| `rival_tag.png` | 160 × 24 | A paper tag on a string, empty, for "Kelp_Queen is 340 ahead". |
| `tab.png`, `tab_on.png` | 70 × 28 | A filing-tab for the stat tabs, off and on. |

**Checker:** sizes, binary alpha, and every plate's inset boxes free of detail (one colour, ±8 in each channel).

## A6. Run file: `ui/board/run_file.png`

A specimen file folder, 360 × 600, opened from a board row. It shows another diver's run.

Keep empty (x, y, w, h):

| Box | What the code draws there |
| --- | --- |
| 20, 20, 320, 40 | Their name, title and suit chip. |
| 20, 70, 320, 120 | The build: item icons in a grid, each with its level. |
| 20, 200, 320, 60 | The route: the doors taken, and doses paid as red tags. |
| 20, 270, 320, 150 | Their ledger, as on A3. |
| 20, 430, 320, 60 | Killer and best chain. |
| 20, 510, 320, 70 | The WATCH button: draw it as a separate sprite `run_file_watch.png`, 200 × 56, with a pressed frame `run_file_watch_on.png`. |

**Checker:** sizes, binary alpha, and empty boxes as in A5.

## Order

Draw A1 and A2 first; S1 waits on them. Then A3 and A4 for S2, then A5 and A6.
