# Daily Lab: the lab-journey screens

Status: designed with Mathew on 2026-10-28 through mockups; decisions in §9. Build plan: `docs/superpowers/plans/2026-10-28-lab-journey-screens.md`.

- Mockups (canvas): https://claude.ai/artifact/JTN2mfgTVuVfMppAcp27sh (private to Mathew)
- Mockup sources in the repo: `docs/mockups/2026-10-28-lab-screens/`. It holds `boards/` (one `.dc.html` per screen), `art/` (the pixel-art scenes), and `scripts/` (the Python that draws the scenes, plus `preview.py`, which renders the boards as plain HTML for checking).
- Related: `docs/2026-10-28-rarity-and-recognition-design.md` (Anomaly, discoveries) and `docs/2026-10-27-composable-items-augments-design.md` (items).

## 1. Why

Mathew, after his phone playtest: the fight is getting better, but the game around it feels incomplete. A Wordle- or Krillion-style daily needs a journey of screens that brings people back, makes them feel seen and gives them something to share. The first mockups looked generic and AI-made (bordered rectangles, tile grids, pill chips, tiny letter-spaced labels), and Mathew asked for a look that is unique to this game.

**The direction he approved: the lab is the interface.** Every screen is a physical object in the research station, not a menu. Players never see an app panel; they see a tank, a clipboard, a terminal, a shelf of jars, a printed label.

## 2. Goals, non-goals, anti-goals

**Goals**

- A complete daily loop: home before and after the dive, the result report, stats, a collection, a shareable image, and a first-run onboarding.
- Every screen reads as a lab object, in the game's palette and pixel art.
- Phone-first, 390×844, touch only.
- No emojis anywhere (Mathew's standing rule).

**Non-goals for this project**

- Computing Anomaly and rarity. That is the rarity project. These screens show its outputs and fall back gracefully when they are missing (§9 Q1).
- Real-player data or a backend.
- The item rework (Kimmy's Chunk 2), and new gameplay.
- Restyling the in-run HUD, the reel and the briefing. They keep working as they are; the reel and briefing can follow later in the same language.

**Anti-goals**

- Anything that looks like a generic app: bordered cards in grids, pill chips, tracked-out caps labels everywhere, centred hero plus one button plus three cards.
- Covered text: no element may sit on top of text or another element (Mathew checked this explicitly).
- Spoilers on the share card: no build, item, reaction or boss-counter names.
- Hints before discovery: the archive never names or describes a reaction the player hasn't found (the item design's no-signposting rule).

## 3. Visual language (rules for every screen)

- **Objects, not panels.** Each screen is one drawn scene (pixel art at 2× scale, nearest-neighbour), with live text and controls placed on the objects.
- **Type comes from the world**, five faces, each with one job:
  - Allerta Stencil: painted signs, stamps and titles.
  - VT323: CRT and machine text.
  - Special Elite: typewritten lab paperwork.
  - Gochi Hand: handwriting (Dr. V, notes, tallies).
  - IBM Plex Mono: printed form labels.
  - The game's Pixelify Sans stays in the fight HUD.
- **Ink, not borders.** Emphasis comes from rubber stamps, red-pen circles, tape, stickers and printed bars, not from boxes with shadows.
- **The palette** is the game's: navy and indigo station metal, mint for the subject, danger yellow for warnings, lavender CRT text. Paper is off-white (reports), canary yellow (forms) or manila (tags). Ink colours: red for terminated, green for neutralised, admitted and transmit, purple for Anomaly, blue for Dr. V's pen.
- **Dr. V** is the voice: short, deadpan, handwritten in blue. One or two lines per screen at most.
- **Motion** (not in the static mockups, wanted in the build):
  - bubbles rise in the tank;
  - the CRT flickers and the cursor blinks;
  - stamps land with a thump;
  - the DIVE button sinks when pressed;
  - the specimen file prints out of the slot.
- **No element covers text.** Layouts flow top to bottom; anything absolutely placed sits over art, never over copy.

## 4. The journey

```
first ever launch ─► Intake form ─► (sign) ─► first dive with coaching notes ─► ...
any day, not yet dived ─► Home (tank, DIVE button) ─► briefing ─► draft ─► run
run ends ─► Autopsy report (terminated | neutralised) ─► TRANSMIT (share card) | back to lab
any day, already dived ─► Home after-dive (drained tank, countdown, specimen printout)
from Home: clipboard ─► Lab notebook (Archive) · wall CRT ─► Stats terminal · hatch ─► Practice (§9 Q2) · sticky note ─► how to play
```

## 5. Screens

### 5.1 Home, before today's dive (`boards/HomeLab.dc.html`, scene `art/lab_scene.png`)

A lab room. The diver stands in a lit containment tank in the centre: fluid, bubbles, a "SUBJECT 0427" nameplate.

- **Streak:** tally marks scratched into the tank glass, with the day count handwritten beside them.
- **Wall objects are the navigation:**
  - the clipboard opens the notebook (tape label "notebook");
  - the CRT on a bracket opens Stats (stencil label "STATS" above it);
  - the hatch door marked PRACTICE opens practice;
  - the sticky note on the console reads "how to?".
- **Console:** a green CRT shows the dive number and date, "SPECIMEN: CONTAINED" and "ATTEMPTS LEFT: 1". A big red DIVE button sits in a hazard-ringed housing, labelled "RELEASE SUBJECT".
- The title "DAILY LAB" is stencilled on the wall, with the line "Station 4 · deep containment · one dive a day".
- **The diver sprite:** use Gemini's new standing pose holding the day's gun (`hero/hero_menu_pose_<gun>.png`, delivered 2026-10-28 and not yet reviewed by Mathew). Until it is approved, use the armed rifle frame.

### 5.2 Home, after today's dive (`boards/HomeLabAfter.dc.html`, scene `art/lab_after.png`)

The same room, changed by the dive:

- the tank is drained and cracked, with "VACANT" taped to the glass and the nameplate reading "0427 · FILED";
- one more tally mark;
- a nixie-style countdown clock appears on the wall: "NEXT DIVE" and HH:MM;
- the wall CRT becomes "TODAY'S SUBJECTS" with a "▲YOU" marker under your bar;
- the console CRT reads "DIVE 008 FILED", the outcome, and a "TRANSMIT FILE" command, which shares;
- **the specimen file printout** comes out of a slot in the console, as torn typewriter paper: dive number, an Anomaly stamp, class, "1 in N subjects", and one rare fact. Tapping it opens the autopsy;
- the sticky note carries tomorrow's one-line teaser.

### 5.3 Autopsy report (`boards/Autopsy.dc.html` terminated, `boards/AutopsySolved.dc.html` neutralised; scene `art/desk.png` plus overlay `art/desk_top.png`)

A typed report on a clipboard on a steel desk. The clip and the red ballpoint pen sit above the paper.

- **Header:** "STATION 4 · CONTAINMENT LAB / AUTOPSY REPORT / Dive 008 · date · Subject 0427".
- **A row with the outcome stamp and the specimen polaroid:**
  - the stamp is red TERMINATED or green NEUTRALISED;
  - the polaroid shows the boss sprite, paper-clipped, with its name handwritten;
  - on a clear, the photo is greyed and crossed out in red pen.
- **Typed fields with dotted leaders:** Cause or Outcome, Time in water, Confirmed kills, Issued weapon.
- **"SPECIMEN LAYERS"** as typed checkboxes: "[X] Plating · countered, Radiation", "[ ] Barrier · resisted", "[ ] Flesh · not reached". Dr. V adds a margin note under them, such as the counter the player needed, or "all three. textbook."
- **"MUTATIONS LOGGED (n)"**: the augment icons as white sample stickers.
- **"REACTIONS OBSERVED"**: typed names. A reaction that is new to science gets a red-pen circle and "new to science!".
- **Anomaly:** a purple stamp with the class, plus "rarer than 1 in N subjects".
- **Dr. V's sign-off:** one deadpan line.
- **Actions, pinned to the bottom of the sheet:** a TRANSMIT rubber stamp (share) and a "back to lab" tab.
- The current path map (`src/ui/web.js`) moves to an optional second sheet (§9 Q4).

### 5.4 Stats terminal (`boards/Stats.dc.html`, casing `art/crt.png`)

A chunky CRT monitor fills the screen (plate "LAB-4 RECORDS", knobs, speaker, power lamp), with green phosphor text, scanlines and a vignette:

- the header and dives on file;
- **the big four:** DIVES, CLEARED %, STREAK, BEST;
- **DEPTH REACHED:** drawn bars for floors 2–5, boss and clear, with "◀ TODAY" on today's row;
- **LAST 28 DAYS:** drawn squares (filled dived, outline missed, dim still to come);
- **SPECIMEN RECORD:** down out of met, per boss strain;
- **highlights:** peak Anomaly, best gun, rarest find;
- a blinking prompt, with [N] NOTEBOOK, [S] SHARE and [L] LAB as commands.

Bars and squares are drawn shapes, never block-character glyphs (VT323 lacks them).

### 5.5 Lab notebook: the Archive (`boards/Notebook.dc.html`, scene `art/archive.png`)

Shelves of specimen jars on the hull wall, titled "THE ARCHIVE", with "n of N catalogued".

- **Found entries** glow in the reaction's colour, with a specimen inside and a code label (R-01, …).
- **Unfound entries** are dark, dusty jars labelled "?", with no name, no recipe and no hint. A note reads "dark jars: not yet seen by you".
- **Tabs are tape strips:** reactions, mutations, specimens, guns. Each tab uses the same jar shelf.
- **Tapping a jar** lights it with a lamp and shows a manila tag on a string: the code and name, its recipe and effect (found entries only), first seen (dive and date), "Found by N% of subjects", and a CATALOGUED stamp.

The data is a persistent, on-device log of discoveries (§6).

### 5.6 Share card (`boards/ShareCard.dc.html`, silhouette `art/silhouette.png`)

A 4:5 image (1080×1350 when exported) of a thermal-printed specimen label, taped onto a dark spotlit background. It has a perforated top and bottom, a hole punch, and a vertical serial number down the side. Top to bottom:

- a reversed black bar: "DAILY LAB" and "#008";
- "SPECIMEN LABEL · STATION 4" and the date;
- "SUBJECT 0427 CLASSIFIED AS / ANOMALY IV / rarer than 1 in N subjects";
- **the diver's silhouette** in a photo box, edged in the build's element colours, with the outcome stamp on the photo;
- **fields:** outcome, boss layers broken, time in water, issued gun (the gun is the same for everyone, so it isn't a spoiler);
- a **dive log** of five floor cells plus a boss cell;
- **discoveries** as two small jars, with a count and "n new to science";
- a barcode, then "dailylab.app · same dive for everyone. beat 0427."

**Rule:** no build, item, reaction or boss-counter names on the card. A plain-text version of the same content stays available for places that can't take images.

### 5.7 First-run onboarding (`boards/Intake.dc.html`, `boards/Coaching.dc.html`)

Shown once, on the very first launch on a device.

**Intake.** A canary-yellow carbon-copy form ("FORM 01 · COPY 2 OF 3") in a metal in-tray on a slate desk, held by a bulldog clip, with the red pen beside it. It is deliberately not the autopsy's clipboard.

- **Content:** the assigned subject number and the intake date.
- **"The arrangement"** as tick-boxes:
  - one specimen a day;
  - the same one and the same gun for everyone;
  - one attempt, about three minutes;
  - pick a mutation between floors;
  - some react, and we won't say which.
- **"Operating the subject":** one line of controls.
- **Dr. V's pink sticky note:** "you'll be fine. probably."
- **The signature is drawn by the player.** Finger strokes become ink in a signature box marked with a red "✕ sign here" and a SIGN HERE flag.
  - CLEAR wipes the box.
  - Once there is enough ink, the ADMITTED stamp goes solid and ENTER THE TANK appears.
  - The signature is kept on the device and can reappear on the subject's papers.

**Coaching.** The first dive starts with Dr. V's marker notes over the live arena. "REC · DR. V OBSERVING · FIRST RELEASE" shows in the corner. The notes are yellow arrows and circles in handwriting:

- around the diver: "this is you, 0427. drag anywhere to swim.";
- around the nearest enemy, with darts flying at it: "your gun fires on its own, at whatever is closest.";
- pointing at the mutants: "those things want to touch you. don't let them.";
- by a pulsing DASH ring: "tap to dash. you can't be hurt mid-dash."

Each note fades once the player has done that thing. "tap to skip" sits at the bottom. While the notes are up, the fight is slowed or paused, the floor-1 timer doesn't run, and enemies hold at their bulkheads until the player first moves.

## 6. Data the screens need

The data lives on the device (`src/storage.js`, localStorage with the existing in-memory fallback):

- **Subject number:** assigned once per device, four digits, seeded or random.
- **History:** one record per dive: date key, cleared, floor reached, boss layers broken, clear time or time in water, kills, gun, build ids, reactions found, Anomaly class and count when available. It drives the streak, the stats, the 28-day squares, the specimen record and the highlights.
- **Discoveries log:** per entry: id, kind (reaction, mutation, specimen, gun), first-seen date key and dive. "Found by N%" comes from the rarity data when present.
- **Onboarding done flag**, and the signature (stroke points).
- `game.finish()` already records most of a run's fields in `result` and `result.stats`. It needs to add boss layers broken and the reactions found (by id).

The streak counts consecutive day keys with a recorded dive. Missing a day resets it to 0 at the next dive.

## 7. Constraints

- Plain JS and DOM like the existing `src/ui/*.js`, with no framework. The Node tests import these modules, so there's no DOM access at import time.
- **Fonts are self-hosted** in the repo (all are OFL), not loaded from Google at runtime, so the game works offline. (My call.)
- **Pixel-art scenes:** the generator scripts in `docs/mockups/.../scripts/` are the source of truth until Gemini repaints them (§9 Q3). Exported PNGs go under `assets/ui/scenes/` and are registered in the manifest.
- **The share image** is drawn on a canvas, exported as PNG, and shared with the Web Share API (files), falling back to download or copy. (My call.)
- Everything must meet the existing gates: `node --test` and `node tools/verify_build.mjs`. The art goes through `verify_art_guardrails.py`.
- Text stays readable: at least 4.5:1 contrast for body text on paper and CRT. Every tappable object is a real `<button>` or `<a>` with an aria-label.

## 8. Left to the builder

- The exact layout coordinates over the scene art (the mockups give them), animation timings, and the sounds for stamps, printer, CRT and button.
- How the tank and console scenes scale to phones other than 390×844: keep the art at a fixed aspect ratio and letterbox with the wall colour.
- The share card's export resolution and its text fallback wording.

## 9. Decisions (my calls, 2026-10-28)

Mathew handed these to me with one rule: pick whatever hooks players and has worked in successful games. Each line gives the precedent.

1. **Simulated rarity is built in this project.** "Rarer than 1 in N" and the Anomaly class are the reason to share and the "being seen" hook (Krillion's rarity tiers; Wordle's "X/6" is a status line people post). Without it the share card and the specimen file are flat. As the rarity note (§4.1) says, a build tool runs the headless harness over a fixed, seeded population of bot runs for each day key (mixed strategies) and writes a small static table per day, which ships with the game. The player's run is ranked against it, and the rarity note's Anomaly classes I–V map onto frequency bands. "Found by N%" in the archive comes from the same table. A day without a table (offline, or not yet built) hides the Anomaly lines instead of guessing.
2. **Practice unlocks after today's dive.** Before the dive the hatch reads "PRACTICE · AFTER TODAY'S DIVE". After it, practice runs on random seeds: unranked, recording nothing to history or streak, and with no share. Scarcity of the real dive is what makes daily games a ritual (Wordle, NYT games: one a day), but a post-dive sandbox keeps people playing instead of closing the app (Balatro and Slay the Spire dailies sit beside free play; Wordle clones thrived on "unlimited"). Practice dives never reveal tomorrow's boss.
3. **Ship the code-drawn pixel scenes now.** Getting the full loop onto phones matters more than final art. The scenes are already in the game's palette and pass the mockups. Gemini repaints later from the mockups, as a drop-in PNG swap with the same layout.
4. **Drop the path map from the report.** The share card's dive log (five floors plus boss) already tells the run at a glance, the Wordle-grid way. A second sheet adds a tap nobody needs. `src/ui/web.js` stays in the repo unused until removed in a later cleanup.
5. **Gemini's standing and home-screen poses, floor tiles, decals and procedural floor are committed** (after the gates pass) so the home screen can use the pose. Not pushed.
