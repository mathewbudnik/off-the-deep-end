# O2 + O3: The Intro Dive and the Lab Report Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the orientation tank into the intro dive: Vey's radio teaches the controls, a drop to deck 6, a door, a horde nobody survives, then the lab's one-page report and today's dive.

**Architecture:** The scripted beats stay in `src/tutorial.js`, which already drives a real game on `TUTORIAL_KEY`. New beats replace the reel/done ending. Rendering gains two small hooks (`world.artTier` for deck art, `world.introDoor` for the door sprite). The radio strip replaces the marker notes in `src/ui/tutorial-notes.js`. A new `src/ui/intro-report.js` draws the lab report. `src/main.js` routes the tutorial's death and its skip button to that report. O3 (the lab report) is folded in because the intro has no ending without it.

**Tech Stack:** plain ES modules, DOM and canvas, `node --test`. No dependencies, no build step.

**Spec:** `docs/2026-11-07-onboarding-intro-design.md` §5 (the intro dive), §6 (the lab report), §9 (explain once). Story: `docs/2026-11-07-world-premise.md`.

## Global Constraints

- Node: `export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"`; tests with plain `node --test`. Baseline: exactly one pre-existing failure, `tests/main-board.test.js` "main: a ticket that answers after 10 s of the run is ignored". No new failures.
- `verify_build.mjs` stops at that baseline failure; the substitute gate is the benchmark run directly: `node -e 'import("./src/harness.js").then(({simulateRun})=>{let t=0,k=0;for(const s of [1,2,3,5,7,11,13,17,19,23]){const r=simulateRun("2026-10-27","synergy",s);if(r.tierReached>=3)t++;k+=r.kills}console.log(t+"/10 tier3+, kills "+k)})'` must print `10/10`.
- Determinism: randomness only from `rngFor`/the world's own RNGs; no `Math.random` or `Date` in the sim or the script.
- The daily run is untouched: nothing here may change a run on any key other than `TUTORIAL_KEY`. `world.artTier` and `world.introDoor` are unset outside the intro.
- No emojis. No new Python-drawn art. Only existing sprites: `world/wall_d6_door`, `world/descent_section`, `world/fx_breach_debris` (via the existing pod `breach` event).
- Vey's lines, exact, lowercase (`VEY_LINES` in `src/tutorial.js`):
  - swim: `left side to swim. take it slow. nothing down here is in a hurry.`
  - enemy: `your gun aims itself. don't stop moving.`
  - dash: `tap the right side to dash. nothing can touch you mid-dash.`
  - hearts: `the suit takes five hits. those are the hearts, top left.`
  - pod: `supply pod. swim into it.`
  - pick: `the dispensary stocked these for you. hold one to read it.`
  - descent: no line
  - door: `deck 6. the cold lab. i'm behind this door.`
  - horde: no line
  - end: `hold still.`
- **No invented player-facing text.** Every word a player sees or a screen reader announces comes from this list. If a task needs text that isn't here (a label, an aria string), stop and ask the controller — Mathew reviews all copy for voice.
- Radio strip label: `VEY · CH 16`. Skip button label: `skip`.
- Lab report copy (`REPORT` in `src/ui/intro-report.js`): `STATION 4 · INTAKE LOG`; `DIVER {subject} · JOB {dive as 3 digits}`; `Reached: deck {n}`; `Signal: lost`; `Dose taken: {n}`; stamp `RECEIVED`; `FORM 7 · REV. 32 ISSUED`; `Today's job is still open.`; button `TAKE TODAY'S DIVE`.
- Fonts and inks from `src/ui/lab-type.css.js` and the faces already self-hosted. Radio text: VT323 `#5BE38A` on `#07060F`, label `#2F9E5C`, 2px `#1D4A31` border, 4px `#0B0A1F` hard shadow (the approved storyboard).

## Review Focus

1. **A player who dodges perfectly:** a bot that dashes every time it can and keeps swimming still dies before `HORDE_MAX_S + 1` seconds of horde. (Task 1 test `nobody survives the horde, even dashing every chance`.)
2. **Skip at any beat** (mid-swim, on the pick screen, mid-horde): goes straight to the lab report; the report says `Reached: deck 1` if deck 6 was never reached, and `Dose taken: 0` with no pick. (Task 4 model tests + Task 5 manual check.)
3. **Replay from "how to":** a player who already finished the intro replays it from home; finishing again returns home and never touches today's attempt, history or streak. (Task 5 manual check; the tutorial keeps its own key and memory storage.)
4. **The daily run is unchanged:** a normal key never gets `artTier`/`introDoor`, and the benchmark still prints 10/10. (Task 2 test `deck art follows the floor unless the intro overrides it` + the benchmark.)
5. **Hints already taught stay quiet:** after the intro's pod beat, the daily run's "Swim into a supply pod" hint is already marked seen. (Task 5 test or manual check of `lab.hintSeen("pod")`.)

---

### Task 1: The script: Vey's lines, the descent, the door and the horde

**Files:**
- Modify: `src/tutorial.js`
- Test: `tests/tutorial.test.js`

**Interfaces:**
- Produces:
  - `export const BEATS = ["swim", "enemy", "dash", "hearts", "pod", "pick", "descent", "door", "horde", "end"]`
  - `export const VEY_LINES` (beat → exact line or `""` for descent and horde; values in Global Constraints)
  - `export const DESCENT_S = 2.5, DOOR_S = 3, HORDE_WAVE_S = 2.5, HORDE_RING_S = 24, HORDE_MAX_S = 30`
  - `export const DOOR_AT = { x: ARENA.w / 2, y: 120 }`
  - `noteFor(tut) -> { id, text, anchor, dashZone, below }` (same shape as today; `text` from `VEY_LINES`)
  - `tut` gains `reachedDeck` (1, then 6 from the door beat) and `hordeT`.
  - World fields set by the script: `world.artTier = 6` and `world.introDoor = DOOR_AT` from the door beat on; `world.introDoor = null` when the horde starts.
- Consumes: existing `place`, `pack`, `dropPod`, `spawnEnemy`, `landPod`, `podOffers`.

- [ ] **Step 1: Update and add the failing tests** in `tests/tutorial.test.js` (keep the `begin`/`frame`/`run`/`until` helpers):
  - `the intro teaches one thing at a time, in order`: `assert.deepEqual(BEATS, [..."swim", ..., "end"])` as above.
  - `vey's lines are exact`: each beat's `noteFor` text equals the Global Constraints line; descent and horde are `""`.
  - Update `the full script...` so it now runs swim → enemy → dash → hearts → pod → pick, asserts `minHp >= 2` up to and including the pick beat, then that the pick leads to `descent` (not to a reel: `game.state` never becomes `"reel"`).
  - `the descent clears the field and lands on deck 6`: after `DESCENT_S` the beat is `door`, `w.enemies.length === 0`, `w.artTier === 6`, `w.introDoor` deep-equals `DOOR_AT`, `tut.reachedDeck === 6`, and `w.tier` is unchanged (still not a boss floor).
  - `the door is quiet, then opens`: during `door` no enemy spawns; after `DOOR_S` the beat is `horde`, `w.introDoor === null`, and one `w.events.pod` entry has `kind: "breach"` at `DOOR_AT`.
  - `the horde escalates`: enemies alive at horde 5 s < at horde 15 s (idle input, measured on a fresh run each).
  - `nobody survives the horde, even dashing every chance`: from the horde start, drive input `{ mx: cos(t), my: sin(t), dash: true }` each frame; within `HORDE_MAX_S + 1` s of horde, `s.game.state` is `"dying"` or `"result"` and the beat is `end`.
  - `the hearts floor holds while learning, and lifts at the door`: during swim..pick `w.player.hp >= 2` always; during the horde hp may reach 0.
  - Keep `the pod comes back...`, `a dash before the dash beat...`, `the script is deterministic` (extend it to run through the horde: two runs give the same enemy count and the same death frame), `if the gun clears the pack...`, `a pod pick taken before...`.
  - Delete the old reel/done assertions.

- [ ] **Step 2: Run to verify they fail**
  Run: `node --test tests/tutorial.test.js` — Expected: FAIL on BEATS and the new beats.

- [ ] **Step 3: Implement in `src/tutorial.js`**
  - Replace `NOTES` with `VEY_LINES`. The anchors stay as today (player, enemy, hearts, pod, screen); descent, door, horde and end anchor to `{ kind: "screen" }`.
  - `pick` → when back in `fight`: clear `w.enemies`, set `w.hold = true`, enter `descent`.
  - `descent` → after `DESCENT_S`: set `w.artTier = 6`, `w.introDoor = { ...DOOR_AT }`, move the player to `(ARENA.w / 2, ARENA.h - 200)`, `reachedDeck: 6`, enter `door` (`w.hold` stays true: only the diver moves, nothing spawns).
  - `door` → after `DOOR_S`: push `{ kind: "breach", side: "top", x: DOOR_AT.x, y: DOOR_AT.y }` onto `w.events.pod`, set `w.introDoor = null`, set `w.hold = false`, enter `horde` with `hordeT: 0`.
  - `horde` → every `HORDE_WAVE_S`, wave `k` (0-based) spawns `3 + 2k` swarmers at the door (spread ±60 px in x), `speedMult` `0.6 + 0.12k` (capped 1.6), `hpMult` `2 + k`, using `place`-style exact positioning at `DOOR_AT` (not relative to the player). At `HORDE_RING_S` spawn a closing ring of 16 swarmers at radius 120 around the diver. At `HORDE_MAX_S`, if the diver is still alive, set `w.player.hp = 0` (the ring covers it on screen). When `game.state` is no longer `"fight"`, enter `end`.
  - The `p.hp < MIN_HEARTS` floor applies only while `BEATS.indexOf(beat) <= BEATS.indexOf("pick")`.
  - Keep `w.tierT = 0` for every beat, so floor 1 never ends into a reel.
  - Update the file's header comment to describe the intro dive (Vey's radio, deck 6, the horde).

- [ ] **Step 4: Run to verify they pass**
  Run: `node --test tests/tutorial.test.js` — Expected: PASS. Then `node --test` — only the baseline failure.

- [ ] **Step 5: Commit**
  `git add src/tutorial.js tests/tutorial.test.js && git commit -m "feat(onboarding): the intro dive script: Vey's lines, the drop to deck 6, the door and the horde (O2)"`

### Task 2: Deck-6 art and the door on screen

**Files:**
- Modify: `src/render/fx.js:396-397` (the tier the deck art follows)
- Modify: `src/render/draw.js:2032` (the HUD's LAB DEPTH) and next to `drawProps(ctx, world)` at `:2147`
- Test: `tests/render-intro.test.js` (new)

**Interfaces:**
- Consumes: `world.artTier`, `world.introDoor` from Task 1.
- Produces: `export const deckTier = (world) => world.artTier ?? world.tier` in `src/render/fx.js`.

- [ ] **Step 1: Write the failing test** `tests/render-intro.test.js`:
  - `deck art follows the floor unless the intro overrides it`: `deckTier({ tier: 2 }) === 2`; `deckTier({ tier: 2, artTier: 6 }) === 6`; `deckTier({ tier: 3, artTier: undefined }) === 3`.
  - `a daily world never carries intro fields`: a world from `createGame("2026-10-27", createStorage())` after `dive()` and `release(...)` has `artTier === undefined` and `introDoor == null`.
- [ ] **Step 2: Run to verify it fails** — `node --test tests/render-intro.test.js`: FAIL (`deckTier` not exported).
- [ ] **Step 3: Implement.** `fx.js` uses `deckTier(world)` where it reads `world.tier` for the deck art (lines 396-397). The HUD's `LAB DEPTH` uses `depthOf(deckTier(world))`. In `draw.js`, after `drawProps(ctx, world)`, draw `world/wall_d6_door` at `world.introDoor` with `drawSprite(ctx, "world/wall_d6_door", 0, x, y, { scale: 2 })` when `world.introDoor` is set.
- [ ] **Step 4: Run** `node --test` — only the baseline failure (includes `tests/draw-smoke.test.js`).
- [ ] **Step 5: Commit** `git commit -m "feat(onboarding): deck-6 art and the door for the intro dive (O2)"`

### Task 3: Vey's radio strip and the descent

**Files:**
- Modify: `src/ui/tutorial-notes.js`
- Test: `tests/tutorial-notes.test.js`

**Interfaces:**
- Produces: `showTutorialNotes(root, { onSkip }) -> { update(note, pos), descent(on: boolean), destroy }`. `onDone` and the `START TODAY'S DIVE` button are removed (the report replaces them).
- Consumes: `noteFor(tut)` shape from Task 1 (`text === ""` hides the strip).

- [ ] **Step 1: Failing tests** in `tests/tutorial-notes.test.js` (keep the four `placeNote` tests):
  - `the radio is labelled and the skip button is plain`: the source of `src/ui/tutorial-notes.js` contains `VEY · CH 16` and the `skip` label, and no longer contains `skip orientation`, `START TODAY'S DIVE` or `Gochi Hand`.
- [ ] **Step 2: Run** `node --test tests/tutorial-notes.test.js` — FAIL.
- [ ] **Step 3: Implement.**
  - The note becomes a fixed radio strip under the HUD (`top: calc(64px + env(safe-area-inset-top))`, `left/right: 16px`), styled per Global Constraints, with a `VEY · CH 16` label line above the text. Hidden when `text === ""`.
  - The anchor ring stays (pulsing, on the anchor); the arrow is removed. The dash zone stays.
  - `skip` is visible for the whole intro, including pick screens, and sits at `bottom: calc(16px + env(safe-area-inset-bottom))`, right-aligned, so it never covers cards or the strip.
  - `descent(true)` shows a full-screen overlay: `#07060F` background and `assets/world/descent_section.png` at 2× (`360 × 1440`, `image-rendering: pixelated`), centred, panning from top to bottom over `DESCENT_S` (2.5 s) with `steps(...)` timing. `descent(false)` removes it.
- [ ] **Step 4: Run** `node --test` — only the baseline failure.
- [ ] **Step 5: Commit** `git commit -m "feat(onboarding): Vey's radio strip and the drop down the station (O2)"`

### Task 4: The lab report (O3)

**Files:**
- Create: `src/ui/intro-report.js`
- Test: `tests/intro-report.test.js` (new)

**Interfaces:**
- Produces:
  - `export const REPORT` (all copy from Global Constraints).
  - `export function introReportModel({ subject, dive, reachedDeck, picks }) -> { header, diver, lines: [3 strings], stamp, issued, open, button }` where `diver = "DIVER " + subject + " · JOB " + String(dive).padStart(4, "0")`, `lines = ["Reached: deck " + reachedDeck, "Signal: lost", "Dose taken: " + picks]`.
  - `export function showIntroReport(root, model, { onDive }) -> { destroy }`, drawn on the waiver's scene (`ui/scenes/intake_desk.png` + `intake_top.png`, `createScene`, paper `PAPER.report`), stamp in `INK.red`, one button that calls `onDive`.

- [ ] **Step 1: Failing tests:**
  - `the report says exactly what the design fixed`: every `REPORT` string.
  - `the model fills the diver, deck and doses`: `introReportModel({ subject: "6153", dive: 12, reachedDeck: 6, picks: 1 })` gives `diver === "DIVER 6153 · JOB 012"` and `lines` `["Reached: deck 6", "Signal: lost", "Dose taken: 1"]`.
  - `a skipped intro reports what really happened`: `reachedDeck: 1, picks: 0` gives `"Reached: deck 1"` and `"Dose taken: 0"`.
- [ ] **Step 2: Run** `node --test tests/intro-report.test.js` — FAIL.
- [ ] **Step 3: Implement** `src/ui/intro-report.js` (follow `src/ui/intake.js`'s `el` and scene patterns).
- [ ] **Step 4: Run** `node --test` — only the baseline failure.
- [ ] **Step 5: Commit** `git commit -m "feat(onboarding): the lab's report after the intro dive (O3)"`

### Task 5: Wire it into the game

**Files:**
- Modify: `src/main.js` (the tutorial block at `:498-524`, `sync()`'s result branch at `:248`, and the tutorial's frame hook at `:401`/`:459`)

**Interfaces:**
- Consumes: Task 1's beats and `tut.reachedDeck`, Task 3's `showTutorialNotes(root, { onSkip })` with `descent(on)`, Task 4's `introReportModel` and `showIntroReport`.

- [ ] **Step 1: Implement.**
  - The tag at the bottom (`ORIENTATION · UNRANKED`) is removed (the radio strip and skip carry the intro).
  - In the tutorial, `sync()` shows the intro report instead of the autopsy when `game.state === "result"`. Skip also shows the report immediately (destroy the notes, stop the loop's input). The report's model uses `lab.getProfile().subject`, `diveNumber(boardDayKey(new Date()))`, `tut.reachedDeck` and the number of pod picks, `game.world.pickLog.filter((e) => e.source === "pod" && e.pick).length` (the starter the script releases is not a dose the player took).
  - The report's button calls the existing `finishTutorial()` (marks `coached`, goes home).
  - Call `notes.descent(true)` on entering the `descent` beat and `notes.descent(false)` on leaving it.
  - When the script enters the `pod` beat, call `lab.markHint("pod")` (the tutorial's own `storage` is in memory; `lab` is the real profile store), so the daily run never repeats the pod hint.
- [ ] **Step 2: Run** `node --test` — only the baseline failure. Run the benchmark — `10/10`.
- [ ] **Step 3: Phone check** on fresh storage at 390 × 844 (`PORT=8859 node tools/serve.mjs`; headless Chrome + `cdp.mjs`, as in O1): sign the waiver, then play the intro: each Vey line appears at its beat in the radio strip; the pod pick shows "the dispensary…"; the descent pans the station; deck 6 shows the d6 floor and the door; the horde comes through the door and kills the diver; "hold still." shows; the report shows `Reached: deck 6`, `Dose taken: 1`; TAKE TODAY'S DIVE goes home. Separately: skip on the swim beat shows the report with `Reached: deck 1` and `Dose taken: 0`. Screenshot each.
- [ ] **Step 4: Commit** `git commit -m "feat(onboarding): the intro dive ends in the lab's report, then today's dive (O2, O3)"`
