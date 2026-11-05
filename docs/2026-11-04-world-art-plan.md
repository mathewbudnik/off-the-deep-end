# World art plan: the station that is falling into the trench

Status: plan, provisional (2026-11-04). Written by Claude with Mathew, building on Gemini's world-building draft. **Gemini builds the art briefs (A-), one at a time and in order.** Claude wires the code briefs (C-). Mathew decides by playtest.

## Why we're doing this
Daily Lab happens inside a deep-sea research station that failed and is being eaten by today's strain, in the spirit of SOMA and Alien: Isolation. A run goes one deck deeper per floor, so "Lab depth 4/6" should mean a *place*: "I got to the specimen nurseries." The world has three jobs, in this order:
1. Make each depth look like a different part of the station.
2. Tell what happened without words.
3. Look striking.

It must never compete with the fight.

**What each depth should feel like:**
- Depth 1: "this place was working once".
- Depths 3–4: "something was being grown here".
- Depth 5: "it's coming apart".
- Depth 6: "it broke out through the floor".

## How to build every art brief (read before each one)
1. **One asset per brief.** Generate it, check it in the game, and finish it before starting the next brief. Never batch several sprites into one generation.
2. **Pixel art from the image model, never shapes drawn in Python.**
   - Generate the sheet with the image model, on a flat magenta `#FF00FF` background.
   - A script may only cut frames, key out the magenta, and snap colours to the palette (as `tools/extract_spitter_overhaul.py` does).
   - A script must never draw the art with `ImageDraw` rectangles, ellipses or polygons; shape-drawn sprites look bad.
   - If the model's output is wrong, regenerate it. Don't patch it with drawn shapes.
3. **Style** (`docs/art-spec.md` §3):
   - hard pixel edges;
   - a limited palette per sprite;
   - no blur or gradients inside sprites;
   - a 1 px `#0B0A1F` outline on objects;
   - 2 art px per world unit (`SPRITE_K = 0.5`).
4. **Size facts** (these replace older numbers):
   - The arena is **450 × 800** world units.
   - A phone shows about 225 × 400 of it; a PC up to 800 × 500.
   - Floor and wall tiles are 16 units (32 px).
5. **Value band for anything on the fight floor:**
   - between `#0B0A1F` and `#3A4C8F`;
   - low saturation;
   - no pixel brighter than `#3A4C8F`.
6. **Colours never used on the floor, walls or props, even dimmed:**
   - hero mint `#7CF5D0`;
   - danger yellow `#F4E04D`;
   - siren `#FF4058`;
   - rupture `#C2183A`;
   - the element colours (plasma `#FF8A1A`, radiation `#A8FF3E`, nanites `#C06BFF`, cryo `#7FE6FF`, gravity `#4D7BFF`);
   - the loot colours;
   - heart pink.

   Warm pastels (peach `#FFB59A`, pink `#FF9EC7`, soft orange `#FFB36B`) belong to pods and rewards only.
7. **Shapes:**
   - No round dots or dashes 2–6 units across on the floor; they read as shots and drops.
   - No text or one-sided logos on anything the code may mirror.
8. **Done when** (every brief):
   - a showcase PNG in `assets/enemy_review/` (or `assets/world_review/`) shows every frame at 1x and 4x;
   - `python3 tools/verify_art_guardrails.py` passes;
   - `node tools/verify_build.mjs` says ALL GATES PASSED;
   - the asset reads at phone size in the game (`?dev`);
   - Gemini commits one asset per commit, and the message names the brief ID.

## Fixes to the first draft
- **There are 6 floors plus endless**, not 8. Floor 6 is the boss.
- **Enemies don't come out of the walls today.** They spawn just off-screen around the diver, anywhere in the arena.
  - Mathew approved breach spawns (see "Decided by Mathew"), so grates, vents and doors become real spawn points with C-04.
- **No yellow chevrons or green glow on the fight floor.** Yellow means a wind-up and green means toxin, so use worn steel and dark rust instead.
- **No floating vials or clipboards on the floor.** They read as pickups. Ambient life goes behind glass, at the walls, or in the PC side scene.

## The art briefs, in order

### A-01: Pod breach hole (top wall)
- **What:** the hole a drop pod tears through the top wall, in 4 frames: intact wall, dented inward, cracking, torn open. The last frame holds for the rest of the floor.
- **Emotion:** violence and relief at once. Something broke in to help you. It should look like the station was *hurt*, not like a door opened.
- **Where:**
  - It replaces the code fallback in `drawBreach()` (`src/render/draw.js`); today players see a flat polygon, which looks like "a line in a different colour".
  - It's drawn at `pod.from`, on the wall line.
  - Claude rotates it for the left and right walls (C-02), so draw it for the top wall only.
- **File:** `assets/hope/breach_top.png`, 4 frames of **96 × 48 px**, anchor `[48, 4]` (the wall line, centre). Manifest: `{ file, name, frameW: 96, frameH: 48, frames: 4, anchor: [48, 4] }`.
- **Scale:** the torn opening is about 44 units across (88 px) and 18 units deep (36 px), matching `HOLE` in `draw.js`. The pod sprite is 48 px.
- **Palette:**
  - wall `#2F2B6B` and `#232055`;
  - torn metal lips `#3A4C8F`;
  - the void inside `#07060F`;
  - exposed pipe ends `#4D3F63`.
- **Look:**
  - jagged metal petals curled *inward* toward the arena;
  - two or three snapped pipes in the gap;
  - rivets popped loose on the dent frames.
- **Not in this brief:** water and debris (A-02, A-03).

### A-02: Breach waterfall
- **What:** sea water pouring through the open breach onto the deck, looping in 6 frames.
- **Emotion:** pressure. The ocean is getting in; the station is losing.
- **Where:**
  - `drawBreach()` draws `hope/waterfall` at `pod.from` while the hole is open (and for the rest of the floor after C-03).
  - It sits under the pod and enemies.
- **File:** `assets/hope/waterfall.png`, 6 frames of **48 × 80 px**, anchor `[24, 0]` (top centre, at the hole), fps 10.
- **Palette:**
  - water `#3A4C8F`, `#2F3A66`;
  - foam highlights `#9FE8FF`, only in 1–2 px streaks, never as round dots;
  - a pool at the bottom `#232055`.
- **Look:**
  - three or four falling sheets that break into streaks;
  - a splash fan where they hit the deck;
  - the bottom edge fades into a flat puddle shape, which should loop cleanly.

### A-03: Breach debris burst
- **What:** a one-shot burst of metal shards and rivets thrown into the arena on impact, in 6 frames, not looping.
- **Emotion:** impact. A hit you feel in your hands.
- **Where:** a one-shot fx at `pod.from`, the moment the hole opens (C-01 plays it with hit-stop and shake).
- **File:** `assets/world/fx_breach_debris.png`, 6 frames of **96 × 96 px**, anchor `[48, 8]`, fps 18.
- **Palette:**
  - shards `#3A4C8F`, `#2F2B6B`, `#9A96BE`;
  - dust `#232055`.

  No yellow and no fire; this is crushed metal under water, not an explosion.
- **Look:**
  - 8–12 angular shards flying outward in a fan into the arena;
  - slower in the last frames (water drag);
  - gone by frame 6.

### A-04: Spawn grate, bulging
- **What:** a floor grate being pushed up from below, in 4 frames: flat, lifting, bolts popping, buckled.
- **Emotion:** dread. Something is under the floor right now and you can't stop it.
- **Where:** in the floor pass, at a spawn point, about 0.8 s before a pack appears (C-04). This *is* the spawn alert, so it must read at phone size by itself: the bulge and the gap opening should be clear, not subtle.
- **File:** `assets/world/spawn_grate_bulge.png`, 4 frames of **40 × 32 px**, anchor `[20, 16]`, fps 6.
- **Palette:** grate `#232055`, bars `#2F2B6B`, edge `#3A4C8F`, the dark gap `#07060F`. No yellow: code adds bubbles and silt rising through the bars, not markers.
- **Look:**
  - the existing `world/floor_grate` style;
  - the middle bars bend upward and the corner bolts pop out;
  - a dark gap opens along one edge.

### A-05: Spawn grate, burst
- **What:** the grate blowing open and its cover flipping away, in 5 frames. The last frame is an open hole that stays for the floor.
- **Emotion:** "here they come".
- **Where:** right after A-04, the moment the pack bursts out (C-04).
- **File:** `assets/world/spawn_grate_burst.png`, 5 frames of **48 × 48 px**, anchor `[24, 24]`, fps 14.
- **Palette:** as A-04, plus a short water spurt in `#3A4C8F`, with `#9FE8FF` streaks only.
- **Look:** the cover tears off and tumbles up and away; the final frame is a dark square hole with bent bars.

### A-06: Wall pieces, intake deck (depth 1)
- **What:** four 32 × 32 wall tiles that tile with each other around the arena edge:
  - plain bulkhead;
  - porthole window looking out into black water;
  - a pipe run;
  - a sealed blast door (two tiles wide, 64 × 32).
- **Emotion:** "this place worked once". Solid, clean and engineered, with the lights on.
- **Where:**
  - `paintStatic()` in `src/render/fx.js` already tiles `world/wall_*` sheets around the edge.
  - Claude extends the picker for the new pieces (C-05).
  - These replace or extend `wall_bulkhead` and `wall_window`.
- **Files:** `assets/world/wall_d1_bulkhead.png`, `wall_d1_porthole.png`, `wall_d1_pipe.png`, `wall_d1_door.png`, each 1 frame, anchor at the centre.
- **Palette:**
  - steel `#2F2B6B`, `#232055`;
  - rim light `#3A4C8F`;
  - porthole glass `#0B0A1F` with one `#3A4C8F` reflection;
  - a small wall lamp `#9A96BE`.
- **Note:** one tile per generation. Check that it tiles next to the others before making the next.

### A-07 to A-11: Wall pieces for depths 2–6
The same four pieces per depth, one brief per depth, each changed from depth 1 by its story:
- **A-07, Habitation (2):** a flickering lamp (2 frames) and one cracked porthole.
- **A-08, Nursery A (3):** an empty specimen tank set into the wall, glass intact, fluid drained.
- **A-09, Nursery B (4):** a burst tank, chitin crust spreading over the bulkhead seams. The crust is dark violet-grey `#4D3F63`, not green.
- **A-10, Reactor sump (5):** corroded plates, a leaking pipe, and a dim emergency beacon `#4D7BFF` at most 40% brightness. Check this one against gravity blue at phone size.
- **A-11, Trench breach (6):** the wall torn open to black trench rock `#10131C`, with a dim vent glow `#3A1E22`.

Same files pattern: `wall_d<n>_*.png`.

### A-12 to A-17: Floor sector tiles, one sector per brief
Each sector is one brief, with 3–4 new 32 × 32 tiles that join the existing `world/floor_*` set, plus one landmark sprite (up to 96 × 96) placed at a wall or corner, never in the middle third of the arena.

| Brief | Depth | Sector | Tint (within the value band) | New tiles | Landmark |
|---|---|---|---|---|---|
| A-12 | 1 | Intake deck | neutral steel blue | clean plate, painted bay line | the AIRLOCK 2 seal, a large faded stencil |
| A-13 | 2 | Habitation ring | warmer grey-violet | worn plate, standing puddle | a row of open crew lockers |
| A-14 | 3 | Specimen nursery A | sickly desaturated teal-grey (not green) | plate with drain stains | an empty containment ring stencilled BAY 04 |
| A-15 | 4 | Specimen nursery B | as A-14, darker | chitin-crusted plate, slime-stained plate | a burst tank and its glass across a corner |
| A-16 | 5 | Reactor sump | rusted brown-violet | corroded plate, cable bundle | a dark reactor housing behind a grille |
| A-17 | 6 | Trench breach | near-black blue-grey | shattered plate over rock, vent fracture | the breach the strain came through |

### A-18: PC side scene, the hull from outside
- **What:** a tall painted backdrop for the dark bands beside the arena on wide screens: the station hull seen from outside, portholes, cables down into the dark, and marine snow.
- **Emotion:** isolation and scale. You're a tiny lit room at the bottom of the sea.
- **Where:**
  - outside the arena on PC, drawn by a new `src/render/perimeter.js` (C-06);
  - nothing is fought there, so it may be a little brighter than the floor;
  - it still avoids the reserved colours.
- **File:** `assets/world/hull_exterior.png`, 1 frame of 360 × 1000 px (180 × 500 units), mirrored by code for the other side, so put no text on it.

### A-19: The strain outside the porthole
- **What:** a huge dark silhouette that drifts past outside on depths 2–5: a shape, two dim eyes, and a trailing limb. 8 frames, a slow swim.
- **Emotion:** foreshadowing. You've seen it before you meet it.
- **Where:** in the PC side scene (C-06), and once per floor behind a porthole tile.
- **Rule:** the silhouette must not show today's boss layers or their colours, because that would give away the deduction. One neutral shape for every strain.
- **File:** `assets/world/strain_silhouette.png`, 8 frames of 192 × 128 px, anchor centre, fps 4. Colours only `#110F24`, `#15133A`; eyes `#6F5A86`.

### A-20: Descent card art
- **What:** a side cross-section of the station's decks stacked downward, with the hatch on each deck and the trench at the bottom. A strip Claude scrolls during "DEPTH CLEAR" (C-07).
- **Emotion:** going deeper. You can see how far you've come and what's below.
- **File:** `assets/world/descent_section.png`, 1 frame of 180 × 720 px.

## Code briefs (Claude, alongside the art)
- **C-01: pod impact.** Siren light and wall groan before the pod arrives. The arrival time is already known, so the warning is presentation only. Then hit-stop, shake and debris (A-03) on impact, and nearby enemies are pushed away from the hole (a rule change Mathew approved; it lands with a balance check).
- **C-02:** rotate `breach_top` for the left and right walls.
- **C-03:** keep the breach hole and waterfall open for the rest of the floor, not just while the pod exists.
- **C-04: breach spawns.** Packs spawn on screen from grates, vents and doors, after a 0.8 s in-world alert: the grate bulge (A-04), rising bubbles and silt, and a low thud. Then the burst (A-05). This changes where enemies spawn, so it gets a full balance pass and holds every bound.
- **C-05:** a wall picker per depth for `wall_d<n>_*`, and sector recipes per depth in `generateFloorPlan`.
- **C-06:** `src/render/perimeter.js` for the PC side scene and the strain silhouette.
- **C-07:** the descent transition at depth clear.
- **C-08:** an art audit check that every `world/floor_*`, `wall_*` and `decal_*` stays inside the value band and has no reserved colour.

## Decided by Mathew (2026-11-04)
1. **Breach spawns: yes.** Enemies burst out of grates, vents and doors on screen.
   - The alert must not look cheesy and must fit the station: no UI markers, no exclamation icons, no arrows.
   - The warning is the station itself: the grate rattles and bulges (A-04), bubbles and silt jet up through its bars, and a low metal thud sounds, all for about 0.8 s.
   - This changes the rules, so it lands with a balance pass (C-04).
2. **Pod impact disperses enemies: yes.** The impact pushes nearby enemies away from the hole. It scatters them; it doesn't kill them (C-01).
3. **Red mutants: allowed.** The "never red" rule was out of date. Deep crimson chitin, like the new swarmer, is fine. `docs/art-spec.md` is updated.
4. **No sector name on the depth card.** The card stays "DEPTH 3". The sector shows only through the world.

## Out of scope
Floor hazards (slowing water, shocking cables), destructible props in the fight, and new enemy types. Each would be its own proposal.
