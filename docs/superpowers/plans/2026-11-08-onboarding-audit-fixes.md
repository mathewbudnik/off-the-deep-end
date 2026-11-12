# Onboarding audit fixes (passes 1–3) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the nine onboarding audit findings Mathew approved on 2026-11-08: say what the game is, end the intro short of the depths, make the death's meaning clear, give first-day players a practice dive, use one word for items and "Diver" everywhere, plain first-dive gun lines, a home line tying the dive to the job, and smooth cuts between screens.

**Architecture:** Changes sit where each thing lives today: the intro script (`src/tutorial.js`), the radio strip (`src/ui/tutorial-notes.js`), the door draw (`src/render/draw.js`), the lab report (`src/ui/intro-report.js`), the briefing (`src/ui/briefing.js`), home (`src/ui/home.js`), the autopsy/share/notebook copy (`src/ui/result.js`, `src/ui/sharecard.js`, `src/ui/archive.js`), and the page handoffs in `src/main.js`. Picks now go through the DOSE dispensary (`src/ui/dispensary.js`, merged from main) — that file is the other agent's and is not edited here.

**Tech Stack:** plain ES modules, DOM and canvas, `node --test`.

**Spec:** Mathew's approvals in chat, 2026-11-08 (the audit table, the DOSE pick line, the gun lines, "switch to Diver everywhere"). Design base: `docs/2026-11-07-onboarding-intro-design.md` (updated by Task 1 and Task 2).

## Global Constraints

- `export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"`. Full `node --test`: **known failures from main, not ours:** all 12 tests in `tests/main-board.test.js` fail on main (its audio mock lacks `playPropBreak`). Gate = no failures outside `tests/main-board.test.js`. Benchmark (`node -e 'import("./src/harness.js").then(({simulateRun})=>{let t=0,k=0;for(const s of [1,2,3,5,7,11,13,17,19,23]){const r=simulateRun("2026-10-27","synergy",s);if(r.tierReached>=3)t++;k+=r.kills}console.log(t+"/10 tier3+, kills "+k)})'`) prints 10/10.
- Nothing may change a daily run's simulation. UI copy on daily screens changes only where listed.
- Do not edit `src/ui/dispensary.js` or `src/ui/dose-lines.js` (the other agent's DOSE work).
- No invented player-facing or screen-reader text. Exact copy (approved):
  - Vey, intro: pick `this is the dispensary. pull the handle down and hold it until the containers open. tap an item to read it, then tap it again to take it.` · door `that hatch leads down to the lower decks. i'm somewhere below it.` · horde `they're coming up through the hatch. keep moving and fight back.` (all other VEY_LINES unchanged: swim, enemy, dash, hearts, pod, tryit, swarm as now; descent, ring, end `""`).
  - Lab report: under the RECEIVED stamp `You didn't make it back. The job is still open.` · label `TODAY'S DIVE` · lines `Get down six decks and kill the strain at the bottom.` / `You get one dive a day. Everyone gets the same one.` / `How deep you get is your score.` · item line `Items taken: {n}` (was `Dose taken: {n}`) · keep `STATION 4 · INTAKE LOG`, `DIVER {n} · JOB {3-digit}`, `Reached: deck {n}`, `Signal: lost`, `RECEIVED`, `FORM 7 · REV. 32 ISSUED`, `TAKE TODAY'S DIVE`. The old `Today's job is still open.` line is replaced by the new under-stamp line.
  - Briefing gun line, **first dive only**: pistol `An all-rounder. Steady, reliable shots.` · rifle `Fast shots. Stronger at long range.` · shotgun `Six pellets. Strongest up close.` · sniper `Very slow, but every shot hits extremely hard.` (dart keeps its current line). Later dives keep today's numeric lines.
  - Home: the practice note before the player's first ranked dive `practice · doesn't count` (was `after today's dive`); the dive console gains `> JOB: BRING BACK DR. VEY`.
  - Items and Diver: autopsy `MUTATIONS LOGGED (n)` → `ITEMS LOGGED (n)`; autopsy header `… · Subject {n}` → `… · Diver {n}`; share card `SUBJECT {n}` → `DIVER {n}` (both lines); notebook tab label `MUTATION` → `ITEM` and the tab named `mutations` shows as `ITEMS`; any remaining player-facing `subject`/`Subject`/`SUBJECT` on these screens → diver (e.g. home's `1 in N subjects` → `1 in N divers`, archive's `Found by N% of subjects` → `Found by N% of divers`). Code identifiers (variable names, `profile.subject`) stay.
- The intro now ends on **deck 1**: no deck-6 art, no station cutaway pan; `Reached: deck 1`.

## Review Focus

1. **A returning player's saved history and profile** still render home, stats, the autopsy and the share card (old results have no new fields). (Task 4 tests.)
2. **Practice before the first ranked dive** never touches today's attempt, history or streak, and disappears as "doesn't count" once the first ranked dive is filed (the old lock text returns for later days only if the existing rule says so — check it). (Task 5 test.)
3. **Every handoff fades** (waiver → intro, intro → home, home → practice and back) and a fade can never leave the screen black if navigation fails or the page is restored from the back-forward cache. (Task 6 test + manual.)
4. **Vey's strip on the DOSE pick** doesn't cover the handle, FLUSH or the glove at 390×844 and 375×667. (Task 1 screenshots.)
5. **The intro on deck 1** still shows the hatch, the vents and the horde in view; the report says `Reached: deck 1`. (Task 1 tests + screenshots.)

---

### Task 1: The intro ends on deck 1, and Vey teaches the dispensary (pass 1)

**Files:** `src/tutorial.js`, `src/ui/tutorial-notes.js`, `src/render/draw.js` (door sprite), tests `tests/tutorial.test.js`, `tests/tutorial-notes.test.js`, `tests/render-intro.test.js`; docs `docs/2026-11-07-onboarding-intro-design.md` §5.

- [ ] **Step 1: Failing tests.** VEY_LINES pick/door/horde exact as above; after the descent the world has no `artTier` (deck 1 art), `introDoor` deep-equals `{ x: DOOR_AT.x, y: DOOR_AT.y, sprite: "world/wall_d1_door" }`, `tut.reachedDeck === 1` at every beat; `stripSlot({ id: "pick" })` returns `"top"` (Vey's strip must not cover the DOSE thumb zone); the existing horde/vent/try-it tests still pass.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement.** The descent becomes a short cut to black (keep `DESCENT_S`; `notes.descent(on)` shows a plain black fade overlay — remove the station cutaway image and its pan, keep reduced-motion safe) and lands on deck 1's lower area with the hatch: no `artTier`, `introDoor` carries the `wall_d1_door` sprite. `draw.js` draws `world.introDoor.sprite` (fall back to `world/wall_d6_door` if a world ever lacks it). The pick strip slot becomes `"top"`. Remove the now-dead `holdMs` intro wiring if any remains in main.js (picks go through DOSE). Update the design doc §5 (deck 1, the hatch, the new lines, DOSE teaching line).
- [ ] **Step 4:** full suite (gate per Global Constraints), benchmark. Screenshots at 390×844 and 375×667 (`?sim&fresh&tutorial`): the DOSE pick with Vey's strip on top, the hatch beat, stage 2 with vents in view. Name `a1-*.png`.
- [ ] **Step 5:** Commit `feat(onboarding): the intro stops at deck 1's hatch, and Vey shows how the dispensary works`.

### Task 2: The lab report is the bridge into the game (pass 1)

**Files:** `src/ui/intro-report.js`, `tests/intro-report.test.js`, docs §6.

- [ ] **Step 1: Failing tests:** every report string above; the model's lines read `Reached: deck {n}`, `Signal: lost`, `Items taken: {n}`; the bridge block (`TODAY'S DIVE` + three lines) and the under-stamp line are in the model.
- [ ] **Step 2:** FAIL. **Step 3:** implement on the same paper/scene; layout top to bottom: header, diver/job, the three status lines, RECEIVED stamp, the under-stamp line, the TODAY'S DIVE block, the small issued line, the button. Nothing clipped at 375×667. **Step 4:** full suite; screenshot `a2-report-390.png`, `a2-report-375.png`. **Step 5:** Commit `feat(onboarding): the lab report says what happened and what today's dive is`.

### Task 3: Plain gun lines on the first dive (pass 1)

**Files:** `src/ui/briefing.js`, `tests/briefing.test.js`.

- [ ] **Step 1: Failing tests:** `gunLine(weapon, { firstDive: true })` returns the four plain lines; with `firstDive: false` it returns today's `GUN_LINE` text (rifle/shotgun/sniper numeric lines unchanged).
- [ ] **Step 2:** FAIL. **Step 3:** export `gunLine`; `gunCard` uses it with the briefing's `firstDive`. **Step 4:** full suite. **Step 5:** Commit `feat(onboarding): the first briefing describes the gun in plain words`.

### Task 4: One word for items, and Diver everywhere (pass 2)

**Files:** `src/ui/result.js`, `src/ui/sharecard.js`, `src/ui/archive.js`, `src/ui/home.js`, `src/ui/intro-report.js` (already "Items" from Task 2 — verify), tests: `tests/result.test.js`, `tests/sharecard.test.js` (if present), `tests/archive.test.js` (if present), `tests/diver-wording.test.js` (invert its "lab voice keeps Subject" assertions to assert Diver).

- [ ] **Step 1: Failing tests** for each string change in Global Constraints (prefer model/DOM assertions over source greps where the module exposes a model).
- [ ] **Step 2:** FAIL. **Step 3:** change exactly those strings. **Step 4:** full suite. **Step 5:** Commit `feat(onboarding): items are items and the player is a diver on every screen`.

### Task 5: A practice dive on day one, and the job on home (pass 2)

**Files:** `src/ui/home.js` (model + view), `src/main.js` (practice gating), tests `tests/home.test.js`.

- [ ] **Step 1: Failing tests:** `homeModel` for a player with no ranked history exposes practice as available with the note `practice · doesn't count`; after a ranked dive the existing rule is unchanged; the console lines include `> JOB: BRING BACK DR. VEY`.
- [ ] **Step 2:** FAIL. **Step 3:** implement; practice keeps using `practiceKey` (2001–2019 seeds) and its in-memory storage — never today's key. **Step 4:** full suite; screenshot home for a new player `a5-home-390.png`. **Step 5:** Commit `feat(onboarding): new divers can practise before the dive that counts; home names the job`.

### Task 6: Cuts to black between screens (pass 3)

**Files:** `src/main.js` (every `location.href = …` handoff: `toTutorial`, `finishTutorial`, practice in/out, and any back-to-lab navigation), `index.html`/the loader (`#dl-loader`) if needed; test `tests/main-feel.test.js` or a new `tests/handoff.test.js` for the pure part.

- [ ] **Step 1: Failing test:** a pure `fadeThen(go, { doc, ms })` (or similar) that adds a full-screen black overlay, waits `ms`, then calls `go`; and that the loader starts black and fades out on load. Also: a `pageshow` with `persisted` (back-forward cache) removes any lingering overlay.
- [ ] **Step 2:** FAIL. **Step 3:** implement with `PALETTE.ink` (no new hex literals), ~250 ms out, the loader fading in from black; reduced motion = instant cut, no animation. **Step 4:** full suite; manual check of waiver → intro → report → home in headless Chrome (no white/light flash between screens; screenshot mid-cut `a6-cut.png`). **Step 5:** Commit `feat(onboarding): screens cut through black instead of flashing`.
