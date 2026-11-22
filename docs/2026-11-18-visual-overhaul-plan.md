# Visual overhaul: from flat deck to living station

**Status:** proposed 2026-11-18, waiting on Mathew's approval. Every design call here is provisional until he plays it.
**Target:** Mathew's Gemini sample of a diver fighting in a flooded lab, recomposed for a vertical phone.
**Scope:** the scenery, lighting, projectiles, HUD and hits. Mobs come last, as Mathew asked.

## Progress

- **2026-11-18, V4 HUD built.** Two riveted corner panels (`src/render/hud-panels.js`): heart vials with a "4/5" count, level badge and XP tube, one element gauge per family with its boss multiplier, depth plate, nixie clock, six depth fuses with the boss skull, nixie score and the chain plaque. The kit's art with baked-in numbers is not used; every number is drawn live.
- **2026-11-18, V2 first pass.** The baked floor is graded to dark flooded teal once per floor (`fx.js` `floodGrade`), the diver casts a mint light pool (`depth.js` `drawHeroPool`), and shots light the water in their element colour (`draw.js` `SHOT_GLOW`). All render-only; the sim fingerprint is unchanged.
- **2026-11-20, V3 and V5 art wired.** Gemini's element trails and impacts (`fx/trail_*`, `fx/impact_*`), lasting splats and tumbling gibs (`world/splat_*`, `world/gib_*`) and `fx/suit_leak` (now on deep endless hits; the hunt was removed later that day) are drawn. Render-only; the sim fingerprint is unchanged.
- **2026-11-21, V5 diver: commission, not generation.** The critique (`docs/2026-11-21-diver-redesign.md`) found the live diver muddy: 79 colours, 26% interior black, and only 16% mint. Suits recolour only 25% of it. Mathew chose to have a pixel artist draw a channel-painted base diver that takes every suit (`docs/2026-11-21-diver-artist-brief.md`). The diver half of V5 waits on that art.
- **2026-11-22, crisp pixels and the review page.**
  - **Pixels:** the canvas now draws every art pixel as exactly 2×2 canvas pixels when the screen allows (4 px per unit), or 1:1 with the screen when it doesn't (`camera.js` `canvasRatio`, `crispScale`). Before, 3 px per unit put art pixels on 1.5 canvas pixels and the browser stretched them again, so they came out 1 to 4 device pixels wide. On a 3× phone the canvas has about 1.6× more pixels than before, so watch frame rate on an older phone. Render-only.
  - **Review page:** `diver-review.html` shows Gemini's diver v2 drops at phone size, with the rifle on the grip marker and a button per suit, next to the live diver. `tools/stage_review.mjs --deploy` uploads it to the Pages `review` branch.
- **Next:** V1 room (back wall, side walls, props) needs the Gemini room-parts sheet from section 5. Without it, the next code-only step is more light sources: pods, terminals and enemy tells.

## 1. The finding that shapes the plan

I measured one Depth 1 frame of the game against the sample.

| Measure | Sample | Game today |
| --- | --- | --- |
| Average brightness | 0.24 | 0.23 |
| Average saturation | 0.61 | 0.67 |
| Brightness of the brightest 5% of pixels | **0.71** | **0.24** |

The game is not too dark or too dull. The sample is just as dark on average, but it has real light in it. Today's frame has almost nothing bright, so nothing glows and the eye has nowhere to land. **Light and contrast are the biggest single gap**, ahead of art detail.

It is one frame early in a fight, so treat the numbers as a direction rather than a final score. The same check becomes a gate in slice V2.

## 2. What the sample does, and what we do today

| Layer | The sample | Daily Lab today | The change |
| --- | --- | --- | --- |
| **A place** | A room: back wall of machines, side walls, doorways, pipes | An open plate floor; walls only show at the arena's far edges | Build real rooms |
| **Colour** | Teal water, warm rust walls, saturated accents | Blue-purple almost everywhere | New palette: cool floor, warm walls, hot accents |
| **Light** | Signs, screens, mushrooms and shots all cast colour | A flat tint that darkens each depth | Replace the tint with real light sources |
| **Floor** | Rippling water with reflections, grates under it | Static tiles | Animated water and reflections |
| **Detail** | Crates, debris, cables, terminals, fungus | Sparse decals | Props with a clear layout |
| **Shots** | Every element has its own shape, trail and impact | Mostly coloured darts | A kit for each element |
| **Hits** | Blood and gibs stay on the floor | Hits fade quickly | Lasting splatter, bigger impacts |
| **Hero** | Warm yellow suit that pops off the teal floor | Mint suit | Keep the mint suit and make the floor work around it (art rule 6) |
| **HUD** | Two framed panels, coloured labels, a minimap | Loose numbers on the arena | Two framed panels and a working minimap |

## 3. Fitting it to a vertical phone

The sample is wide, and the game is tall. This is the layout to aim for:

```
+--------------------------------------+
| [HEALTH 3/3 ====]    DEPTH 2/6  0:22 |
| RIFLE   x2.5         SCORE    15,420 |
| [item][item][item]   +------------+  |
|                      |  MINIMAP   |  |
|======================+------------+==|
|  BACK WALL: terminals, signs, door   |
|--------------------------------------|
| pipe |                        | pipe |
| wall |     teal water floor   | wall |
|      |                        |      |
|      |      grates, debris,   |      |
|      |      glowing fungus    |      |
|      |                        |      |
|      |        THE DIVER       |      |
|      |                        |      |
|      |                        |      |
|--------------------------------------|
|  FRONT LIP: dark rail and shadow     |
+--------------------------------------+
```

**HUD contents.** Everything shown is real game data. Nothing is invented to fill a panel.

| In the sample | In Daily Lab |
| --- | --- |
| Health bar, 3/3 | A segmented bar, one segment per heart |
| Weapon and ammo list | Today's gun and the chain multiplier (the game has no ammo) |
| Gold | Dropped (the game has no gold) |
| Level 1-4 | Depth 2/6 and the floor clock |
| Score | Score, in gold |
| Depth 1800m | Dropped from the HUD, or used as flavour on the floor card |
| Item icons | Your items, with a +N past the first few |
| Minimap | Dropped (Mathew 2026-11-18: too much for a daily phone game). Six depth segments in the right panel show the dive's progress |

The last HUD felt cluttered because its pieces floated separately. Here the same information sits inside two frames with aligned labels, which is why the sample reads as clean. The minimap also earns its place: the arena is larger than the screen, so it shows where the pod or target is.

## 4. The build, in order

Each slice is playable on a phone and passes `verify_build.mjs`. **V1 to V5 change only drawing.** The fingerprint from `tools/sim-version.mjs` must stay the same, so balance, replays and the leaderboard cannot break.

| Slice | What gets built | Done when |
| --- | --- | --- |
| **V0 Style lock** | One Gemini room-parts sheet, snapped to the pixel grid and locked palette, then assembled into a vertical mockup using the game's real layout | Mathew approves the assembled mockup as the target |
| **V1 The room** | Depth 1 only: back wall, side walls, front lip, new floor, props | A Depth 1 screenshot reads as a place, side by side with the target |
| **V2 Light and water** | Glow from signs, screens and fungus; shots light the floor; moving water and reflections | Brightest 5% of pixels reaches about 0.6 or more, at 60 fps on a mid-range phone |
| **V3 Projectiles** | Muzzle, shot, trail and impact for each gun and element | Each element is recognisable from a still frame |
| **V4 HUD** | Two corner panels (layout A1, chosen 2026-11-18). Left: hearts with an "4/5" count, level and XP, one row per element with its icon and boss multiplier (`layerCurve`: x1.0, x1.4, x1.8, x2.0). Right: depth and clock, six depth segments, score, chain multiplier. No minimap, no item icons | Readable at 360 px wide, both panels within the top fifth of the screen |
| **V5 Diver and hits** | Mint diver with a dark outline and a soft pool of light, lasting splatter, gibs, heavier impacts | The diver is the first thing you spot in a busy frame, kills feel heavy, and "reduce effects" turns the gore off |
| **V6 Six depths** | A distinct room kit for each depth, with menus matched to the new look | Any two depths are easy to tell apart |
| **V7 Room shape** | A smaller arena and possibly solid cover (see decision 2) | Balance gates pass without loosening any bound |
| **V8 Mobs** | New enemies in the same style | Mathew's call, later |

### Elements in V3

Shot shape comes from the gun and trail and impact come from the element, so 4 guns and 6 elements need 10 sets of art, not 24 combinations.

| Element | Look, taken from the sample | Impact |
| --- | --- | --- |
| Plasma | Fireballs with smoke trails | Orange-white blast |
| Radiation | Green needles with dripping streaks | Toxic splash |
| Cryo | Ice-blue thrust trail | Frost shards |
| Nanites | Forked violet lightning that lights the floor | Crackling node |
| Gravity | New: a dark core with a bending blue ring | Inward pull |
| Kinetic | Brass slugs with a hot streak | Sparks |

## 5. Art rules

These keep the new art looking like one game.

1. **One chunky pixel size.** World art moves to 1 art pixel per arena unit, about 225 art pixels across a phone. Today's 2 per unit is finer than the phone can show as clean pixels. No smooth vector circles in the world.
2. **Value ladder.** Floor stays dark, props sit in the middle, and only light sources, shots and threats get the brightest values.
3. **Reserved colours.** Bright green stays for pods and toxin, as already agreed, so fungus in the scenery is cyan and teal. Enemy shots keep their own warning colour.
4. **The fight stays clear.** The busiest art lives on the walls and edges. The central floor stays calmer.
5. **Bake what doesn't move.** Each room is drawn once to an off-screen image at floor start, and only lights, water and actors update each frame.
6. **Mint belongs to the diver.** The water stays deep, dark and bluer than the suit, and no scenery uses the suit's bright mint. A dark outline and a soft pool of light keep the diver separate from the floor.

### HUD prompts for Gemini (V4)

**Step 1, design mockup.** Attach the vertical scene image and the A1 layout image.

> Attached are my game scene and my current HUD layout. Redesign only the HUD, keeping the same layout, in the style of chunky mobile pixel-art roguelikes: bevelled dark metal panel frames with small rivets, thick near-black outlines, flat 3-tone shading, and a bold, bright pixel font. Vertical 9:19.5 phone screenshot, with the scene underneath unchanged. Top-left panel: a row of 5 chunky red pixel hearts, the last one empty, followed by "4/5". Below that, a mint "LV 7" badge with a thin mint XP bar. Below that, three element rows, each with a small pixel icon and a multiplier: an orange flame with "x1.8", a violet electric spark with "x1.0", an ice-blue snowflake with "x1.4". Top-right panel: "DEPTH 2" with "0:22" beside it, then a row of 6 small segments with the first done, the second lit gold and the last a small red skull, then "15,420" in large gold numbers and a gold "x2.5" badge. No minimap, no gold, no ammo and nothing else on screen. Both panels stay small, within the top fifth of the screen, leaving the centre clear.

**Step 2, parts sheet** (after Mathew approves a step 1 image; attach it):

> Using the attached image as the exact style reference, make a HUD parts sheet on a flat solid magenta #FF00FF background, every piece separate with wide gaps, no text or numbers anywhere: 1 empty panel frame, 1 full heart, 1 empty heart, 1 blank level badge, 1 XP bar frame and its fill, depth segments (unlit, done, current, boss skull), 1 blank multiplier badge, and six 16 x 16 element icons: orange flame, green radiation symbol, violet electric spark, ice-blue snowflake, blue gravity well, brass bullet. Chunky pixels, bold near-black outlines, flat 3-tone shading, no gradients, glow or blur.

The game draws every number in its own pixel font, so the sheet has no text.

### Art to make in Gemini

| Kit | Pieces |
| --- | --- |
| Back wall | 6 machine and terminal modules, 2 signs, 1 blast door, 2 pipe runs |
| Side walls and lip | 4 wall strips, 2 doorway gaps, 1 front lip |
| Floor | 4 water tiles, 2 grates, 3 worn plates |
| Props | 6 debris and crates, 4 fungus clusters, 3 cable piles |
| Gore | 6 splatters, 4 gib pieces |
| Shots | 4 gun shots, 6 element trails and impacts |
| HUD | Panel frame, bar segments, pixel font, minimap frame |

Sheets go on a flat magenta background, like the DOSE revamp, so the existing cutting approach still applies.

**Art pipeline (tested 2026-11-18 on Mathew's vertical Gemini image).** Gemini only imitates pixel art: that image has about 147,000 colours and no consistent grid. Snapping it to 225 pixels wide with a fixed 45-colour palette made the pixels clean and kept the orange, violet, green and red accents. An automatic palette turned those accents cream and teal, so the palette must be hand-built. Snapping cannot fix layout, and it destroys small text.

1. Gemini makes separate parts on magenta, never a whole screen.
2. A tool cuts each part, snaps it to the grid and maps it to the locked palette.
3. The game assembles the room, so layout is designed rather than generated.
4. Glow, water movement, text and HUD numbers are drawn by the game, not baked into art.

**Prompt for the V0 room-parts sheet** (attach the vertical image as a colour reference):

> Using the attached image only as a colour and subject reference, create a game asset sheet for a top-down pixel art roguelike. Use a flat solid magenta #FF00FF background. Keep every piece separate with wide gaps. Show each piece from straight on. No scene, no characters, no text or labels. Chunky low-resolution pixel art with large square pixels, as if drawn on a canvas 200 pixels wide. Bold near-black outline around every object. Flat shading with 3 to 4 tones per colour. No gradients, blur, glow, soft shadows, noise or dithering. Pieces: 3 rusted riveted wall panels of equal height, 3 lab computer terminals with plain green screens, 1 blank red warning sign, 1 blast door, 2 vertical pipe sections, 2 cyan mushroom clusters, 2 broken crates.

## 6. What gets replaced in the code

| Today | Becomes |
| --- | --- |
| `src/render/depth.js` flat darkness tint | New `src/render/light.js` |
| `src/render/procedural_floor.js` tile scatter | New `src/render/room.js`, reusing the seeded layout approach |
| HUD code inside `src/render/draw.js` | New `src/render/hud.js` |
| Shot drawing inside `src/render/draw.js` | New `src/render/projectiles.js` |
| `assets/world/` (97 files) | Replaced depth by depth as each kit lands |

## 7. Risks

- **Phone speed.** Lighting is the expensive part. It gets a fixed cap on lights, and `src/render/perf.js` drops effects on slow phones.
- **Readability.** A vivid floor can hide threats, so rules 2 to 4 above are checked on every slice.
- **Art consistency.** Gemini drifts between sheets, so every sheet uses the approved V0 mockup as its reference and passes through the same grid and palette snap.

## 8. Decisions for Mathew

1. **Diver colour. Decided 2026-11-18: the diver stays mint.** The floor, outline and lighting adapt to the suit (art rule 6).
2. **Room size (needed by V7, not now).** At 450 x 800 units the arena is about two phone-screens wide, so you rarely see two walls at once. **Recommended: dress the current arena first, then test a smaller one after V6.** Shrinking it changes balance, so it stays separate from the visual work.
