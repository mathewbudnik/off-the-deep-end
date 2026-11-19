# Screens art audit and Gemini prompts (2026-11-12)

Status: audit by Claude (Mathew asked 2026-11-12). Gemini draws, Claude cuts and wires, Mathew approves on the phone. Everything here is provisional until playtested.

## How the audit was done

I opened every screen on a local build at phone size (390 × 844), reached from a fresh profile:
- home before the dive;
- the dossier and specimen file;
- the intake;
- the personnel file;
- settings;
- stats;
- the Archive;
- the dispensary;
- the tutorial with its pause card.

I read the code of the screens I couldn't reach in the browser: the final choice, the name claim, credits, the share card, the boot splash, the tutorial radio, the board, autopsy and debrief.

The rule I judged by: the screens Gemini repainted on 2026-11-11 (home, dossier, intake, autopsy, debrief, board, personnel, settings) set the look. That look is rusted teal-green metal, amber hazard, chunky pixels and light from the top. Any screen still on the October purple-and-navy look, or on plain CSS boxes, now looks like it belongs to a different game.

## What's already done (no new art needed)

- **Home** (both plates), **dossier**, **intake**, **autopsy**, **debrief**, **board**, **personnel file**, **settings**, **practice airlock**: these match each other and look good.
- **The dispensary** keeps its own navy-and-brass look on purpose. DOSE is a different machine with its own bible (`docs/2026-11-07-dose-bible.md`), and it reads as a place.

## What's missing, by priority

| # | Screen | What a player sees today | Why it matters | Fix |
|---|---|---|---|---|
| 1 | **Stats terminal** (`ui/scenes/crt.png`) | A flat purple October CRT with knobs, opened from home every day | The most-opened screen still on the old look | **Gemini G1** |
| 2 | **Archive / notebook** (`ui/scenes/archive.png`) | Purple plank wall, CSS-drawn jars and grey "?" labels | The collection screen; roguelike players live here | **Gemini G2** (room + jar sprites) |
| 3 | **App icon** (`ui/app-icon-*.png`) | The old all-mint diver on navy | The first thing anyone sees on their phone's home screen | **Gemini G3** |
| 4 | **Final choice** (after the boss: DIVE DEEPER / FILE THE REPORT) | Plain CSS text and two generic buttons over the arena | The win moment of the whole run | **Gemini G4** (console panel); the buttons reuse the dossier's red bar and settings' green plate |
| 5 | **Boot splash** ("INITIALIZING CONTAINMENT DIVE…") | Mint text on black | Shows on every launch | **Gemini G5** |
| 6 | **Share card** (`sharecard.js`, `ui/scenes/silhouette.png`) | A purple silhouette of the old diver behind a thermal label | Every share is an ad for the game | **Gemini G6** (backdrop) |
| 7 | **Dossier strain portrait and layer slots** | A grey box with "?", dashed CSS boxes for the three layers, plain colour squares for the reels | Sits next to the new pixel-art frames and looks unfinished | **Gemini G7** parts sheet |
| 8 | **Vey's radio** (tutorial lines) | A green-on-black CSS box | Vey's first impression | **Gemini G7** parts sheet |
| 9 | **In-run HUD** (depth, hearts, pause button, boss bar) | Code-drawn text and boxes; the boss bar frame is purple | Players see it most, but it must stay readable. **Optional**, after the rest | **Gemini G7** parts sheet |
| 10 | **Pause, name claim, credits** | A cream paper card or generic CSS sheets | Small, but off-style | **Code only:** reuse settings' amber clipboard 9-slice and the existing buttons |
| 11 | **Personnel wardrobe slots** | The worn suit is a flat mint square | A suit should show the suit | **Code only:** draw the diver's head recoloured with the suit's ramp (`src/suits.js` already recolours the sheets) |
| 12 | **Dispensary on tall phones** | The machine ends about 80% of the way down; below it is empty navy | Looks cut off | **Check on the phone first.** If it shows, add a cabinet-base strip in the DOSE look (not in this round) |

Cleanup I noticed but didn't touch (not art): these look unused.
- `ui/scenes/desk.png`, `desk_top.png`;
- the old reel in `src/ui/lab.js` (`showLab`/`showReel`, not called from `main.js`);
- its purple 9-slice buttons, terminal frame and rarity tiles.

I'll confirm they're unused before removing anything.

## Rules for every Gemini image (paste this block at the top of each prompt)

```
STYLE RULES (same as the Daily Lab home, dossier and autopsy screens you painted on 2026-11-11 — attach lab_scene.png and autopsy.png as the style reference):
- Chunky pixel art on a clean pixel grid, hard pixel edges, light from the top. No blur, no soft gradients inside shapes, no anti-aliasing.
- Palette: rusted teal-green metal, dark green, rust, worn steel. Deep amber (about #E0A82E) for hazard stripes. Never bright lemon yellow (#F4E04D) and never the diver's mint (#7CF5D0) in backgrounds: those colours are reserved for gameplay.
- NO TEXT ANYWHERE: no letters, numbers, labels, logos or icons. Where a label would go, leave a plain blank plate or a dark empty screen. The game draws all text itself.
- Leave the listed boxes empty and in place. Boxes are (x, y, w, h) in a 390 × 844 portrait canvas, top-left origin.
- Full scenes: deliver at 4× (1560 × 3376) so they downsample to 390 × 844 with nearest-neighbour.
- Separate parts (buttons, frames, jars): put them on ONE sheet on a flat pure magenta (#FF00FF) background, spaced apart, each one fully inside its own area. No shadows that spill onto the magenta.
```

Delivery is the same as last time: raw images go in `assets/ui/review/screens2_raw/`. Claude crops, keys and scales them with a `tools/build_*.py` script, the same way `tools/build_screen_plates.py` and `tools/build_menu_parts.py` did.

---

## G1. Stats terminal: `ui/scenes/stats.png` (replaces `crt.png`)

```
[STYLE RULES]

Paint a full 390 × 844 portrait scene (deliver 1560 × 3376): the lab's RECORDS TERMINAL, a tall wall-mounted archive computer in the station. It is a different machine from the autopsy terminal: make it read as a records/filing machine — a tall CRT with a reel-to-reel tape unit or punch-card slot built into the hardware below it, cable bundles running up the wall, a small brass-free steel nameplate at the top. Same rusted teal metal and dark-green CRT glass as the autopsy screen.

Keep these EMPTY:
- Header nameplate: (142, 18, 108, 26) — a blank riveted steel plate.
- CRT glass: (22, 60, 346, 660) — dark green, empty, a faint scanline texture is fine, no reflections that cover the middle.
- Hardware strip: (0, 730, 390, 114) — vents, two knobs, one round status lamp (unlit, dark green), the tape reels or card slot. No text.
```

## G2. Archive: `ui/scenes/archive.png` (room) and jar sprites

```
[STYLE RULES]

Image 1 — full 390 × 844 scene (deliver 1560 × 3376): THE ARCHIVE, a cold specimen store room in the underwater lab. Three long rusted-steel shelves across the wall, teal tiles behind with a few pipes, a dim lamp above. The shelves are EMPTY (jars are separate sprites). A small clipboard/tag area at the bottom left.

Shelf tops (where the jars will stand) are at y = 208, 392 and 576, each running from x = 14 to x = 376. Make each shelf a strong horizontal plank about 10 px thick, with brackets.

Keep these EMPTY:
- Title wall: (0, 14, 390, 92) — plain wall, the title and a line of text are drawn here.
- Tab row: (20, 68, 350, 26) — plain wall.
- Jar spaces: twelve boxes of (52, 96), four per shelf, at x = 26, 122, 218, 314 and y = 112, 296, 480 (they sit on the shelves). Plain wall behind them, no objects.
- Bottom note line: (20, 588, 230, 24) and pager: (262, 584, 110, 28) — plain wall.
- Back tag area: (16, 780, 160, 56) — plain floor/wall.

Image 2 — magenta parts sheet, each jar drawn at 4× of the sizes below:
- jar_dark: 52 × 96. A dusty sealed specimen jar: thick glass, dark murky inside, a steel screw lid, a BLANK riveted label plate low on the glass. Empty inside — no creature.
- jar_lit: 52 × 96. The same jar, clean glass with a soft inner glow area that is EMPTY and mid-grey/neutral (the game tints it with the specimen's colour and draws the specimen). Lid and label plate as above, label blank.
- jar_open: 52 × 96. The lit jar with its lid lifted and tilted on top (used when a jar is tapped open).
- shelf_tag: 160 × 56. A paper tag on a string, blank (the "back to lab" button).
```

## G3. App icon

```
[STYLE RULES — except: this one IS allowed to have the diver, and it is a square]

A 1024 × 1024 app icon (we downscale to 512, 192 and 180). Attach diver_s_idle.png / hero_menu_pose_pistol.png as the diver reference and match them exactly: the containment-suit diver with the round helmet and red visor lights, lavender back tank, mint suit.

Composition: the diver's head and shoulders, three-quarter view, large and centred, seen through a round brass-free steel porthole ring with rivets; behind the diver, deep teal water with a few bubbles. The diver's mint must be the brightest colour in the image. Must stay readable at 60 × 60 px: big shapes, no fine detail, no text, no border glow. Fill the whole square edge to edge (iOS rounds the corners itself).
```

## G4. Final choice console: `ui/final/console.png`

```
[STYLE RULES]

A single part on a magenta background, drawn at 4× of 340 × 400. This appears over the frozen arena right after the boss dies. It is a heavy wall console that rises from the floor of the station: thick rusted-teal bulkhead metal, hazard-striped amber edges top and bottom, bolts, two cable bundles hanging off the sides.

Keep EMPTY (coordinates inside the 340 × 400 part):
- Stamp area: (30, 20, 280, 80) — plain metal (a NEUTRALISED stamp is drawn here).
- Clear-time display: (70, 110, 200, 70) — a dark nixie-tube or LCD window, empty, unlit.
- Button bay 1: (20, 210, 300, 80) — a recessed empty slot (a red bar button sits in it).
- Button bay 2: (20, 300, 300, 80) — a second recessed empty slot (a green plate sits in it).
No text, no arrows.
```

## G5. Boot splash: `ui/scenes/boot.png`

```
[STYLE RULES]

Full 390 × 844 scene (deliver 1560 × 3376): Station 4 seen from OUTSIDE, deep underwater at night. A huge rusted teal sea-lab hull fills the lower two thirds — big riveted plates, a row of round portholes with dim green light behind them, one heavy airlock door in the middle with amber hazard stripes. Above it, dark water with faint god-rays and drifting particles fading to near-black at the top. Moody, quiet, a little ominous.

Keep EMPTY:
- Title area: (30, 150, 330, 110) — dark water only (the title DAILY LAB is drawn here).
- Status line: (30, 268, 330, 30) — dark water only.
- Nothing bright in the top half; the title must be the brightest thing.
```

## G6. Share card backdrop: `ui/share/backdrop.png`

```
[STYLE RULES — except: size is 1080 × 1350, deliver at exactly that size on the pixel grid (each art pixel 4 × 4 screen pixels)]

The background a shared result image sits on: a steel specimen examination table in the lab seen from straight above, lit by one cold overhead spotlight that makes a bright oval in the middle and falls off to dark teal at the edges. Scratched rusted-teal metal, a drain grate, a couple of clamps at the edges, a few drops of dried green specimen fluid. No diver, no creatures.

Keep EMPTY: the centre (190, 170, 700, 1010) — the brightest, plainest part of the spotlight (a paper label is taped there). Nothing else in the image should compete with it.
```

## G7. Small parts sheet (one magenta sheet, each part at 4×)

```
[STYLE RULES]

One magenta sheet with these separate parts, spaced apart:

1. sealed_specimen — 72 × 72: a sealed specimen canister seen from the front, frosted glass so you CANNOT see what's inside (just a dark blurry shape), amber hazard tape across it, steel caps. Goes in the dossier's portrait frame where the day's boss is still secret.
2. layer_slot_sealed — 90 × 32: a small riveted steel slot plate with a sliding cover shut. 2 versions side by side: shut, and open with an empty dark window.
3. reel_pip — 14 × 14: a small round indicator lamp, 2 versions: off (dark glass) and on (empty light-grey glass the game tints).
4. radio_frame — 358 × 76: the frame of a wall intercom / radio speaker strip: steel bezel, a speaker grille on the LEFT 60 px, a dark-green empty screen area on the right (x 70 to 350, y 10 to 66). Must still look right if the middle is stretched horizontally (9-slice).
5. vey_portrait — 48 × 48: Dr. Vey, a tired scientist in a lab coat, small ID-photo style, matching the staff portrait on the DOSE dispensary (attach a crop of it as reference). Plain teal background.
6. HUD (optional, keep these simple and very readable):
   - heart_full and heart_empty — 14 × 14 each: a chunky red heart with a dark outline, and the same as a dark empty outline.
   - pause_btn — 44 × 44, 2 frames (up, pressed): a square riveted steel button with two vertical bars engraved in it (bars are a shape, not text).
   - depth_plate — 120 × 22: a blank steel nameplate.
   - boss_bar_frame — 320 × 24: a long riveted steel bar frame with a dark empty channel inside (x 6 to 314, y 6 to 18).
```

## Order to ask Gemini in

1. G1 stats and G2 archive: the two daily screens still on the old look.
2. G3 app icon.
3. G4 final console and G7 parts 1 to 3 (the dossier bits).
4. G5 boot and G6 share backdrop.
5. G7 parts 4 to 6 (radio and HUD) last, because the HUD needs a readability check in a real fight.

While waiting on Gemini, the code-only fixes (rows 10 and 11) can be done.

## Done in code (2026-11-12, no Gemini needed)

- **Pause:** on the amber clipboard, the same 9-slice as settings. RESUME is the green plate, the build list sits in the intake's dark panel, and the sound and settings buttons are dark metal slots. The empty panel is hidden before the first item.
- **Name claim:** on the same clipboard. The name goes in a dark slot, CLAIM is the green plate, and "not now" is a link.
- **Credits:** already on the clipboard.
- **Final choice:** a console over the frozen arena, built from existing parts:
  - the intake's dark panel;
  - a bright-green NEUTRALISED stamp;
  - an amber LCD with the clear time;
  - the dossier's red bar for DIVE DEEPER;
  - settings' green plate for FILE THE REPORT.

  G4 replaces the panel when it lands.
- **Wardrobe:** each unlocked suit slot shows the diver's first south idle frame recoloured with that suit's ramp. This is the same recolour the fight uses, since no suit has hand-drawn skin sheets yet. Locked slots are unchanged.
- **Cleanup:** removed `ui/scenes/desk.png` and `desk_top.png` with their manifest entries, and main.js's unused `showLab`/`showReel` imports.
- **Kept:** the old reel in `lab.js`, which tests still cover, and the purple 9-slices, which `applyUiArt` still feeds to the `.dl` screens (web, board loading).

## Gemini handoff

The browser Gemini can't see the repo, so the pack is self-contained, at `~/Desktop/daily-lab-gemini-pack/`:
- `GEMINI-BRIEF.md`: a context message, then one paste-ready job per image;
- `refs/`: the style plates at 2×, the old screens being replaced, the diver and Dr. Vey;
- `layouts/`: grey canvases with coloured keep-empty boxes for G1, G2, G4, G5 and G6.

## Built from Gemini's art (2026-11-12, round 2)

Raw images: `assets/ui/review/screens2_raw/` (g1 to g8). `tools/build_screens2.py` crops, keys, scales and registers them.

- **G1 stats:** `ui/scenes/stats.png` replaces `crt.png`. The readout sits on the CRT glass (50, 207, 292 × 443) and "LAB-4 RECORDS" on the nameplate.
- **G2 Archive:**
  - the new room at `ui/scenes/archive.png`;
  - jars stand on its shelves, whose top edges are at y 206, 403 and 610;
  - lit jars are tinted with the entry's colour, the open jar lifts its lid while the entry's tag shows, and the paper tag is the back button.
  - The note and the pager moved below the third shelf.
- **G4 final choice:** on the console (`ui/final/console.png`), scaled to the screen. The stamp sits on its brown plate, the clear time on its LCD, and the two choices light up inside its bays.
- **G5 boot:** the loader shows `ui/scenes/boot.png`, fitted like the lab scenes, with the title in its open water.
- **G6 share:** the card is drawn on `ui/share/backdrop.png`. The photo is now the current diver holding the run's gun (`heroPortrait`), fitted rather than stretched. `silhouette.png` stays as the fallback.
- **G7a dossier:**
  - the sealed canister (`ui/dossier/sealed`) is the hidden strain;
  - the three layers sit on shut slot plates;
  - the reel pips are lamps lit in their rarity colour.
- **G7a radio:** Vey's tutorial lines sit on the intercom frame (9-slice) with her ID photo. The slim strip on the pick screen hides the photo.
- **G7b HUD:** only the pause key is used.
  - The hearts stay code-drawn: at about 12 px, a downscaled 16 px sprite blurs, and the code heart is already crisp pixel art.
  - Gemini's boss bar came back as a thick 4:1 plate, not a thin bar.
- **G3 App Icon:** Delivered by Gemini on 2026-11-18 (`app-icon-1024.png`, `512.png`, `192.png`, `180.png`). Authentic 16-bit arcade porthole diver with glowing tactical crimson HUD visor, bolted bulkhead frame, and lurking abyssal mutant leviathan. Full edge-to-edge square bleed with zero corner fringe.
