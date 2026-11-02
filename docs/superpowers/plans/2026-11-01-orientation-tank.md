# Orientation Tank (Slice 1b) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the all-at-once first-dive coaching with a separate, scripted tutorial run that teaches one thing at a time, with notes pinned to what they describe.

**Architecture:**
- `?tutorial` boots a real game on `TUTORIAL_KEY` with in-memory storage, like `?practice`.
- `src/tutorial.js` holds the beats and `tutorialTick(tut, game, dt)`, which reconfigures and drives the world (no random spawns, events or scheduled pods, floor clock held, hearts floored at 2).
- `src/ui/tutorial-notes.js` draws the single current note. `main.js` positions it via `worldToScreen`.

**Spec:** `docs/2026-11-01-item-pipeline-design.md` §9.1.

## Global Constraints
- The daily attempt and daily seed are never touched: the tutorial uses its own key and storage.
- One note on screen at a time. A note names nothing the player can't see.
- Text uses the reading font (VT323) or the existing hand font (Gochi Hand) for Dr. V's notes.

## Review Focus
- The pod expires before the player reaches it: re-land it.
- The player dashes before the dash beat: the beat counts dashes from its own start.
- A reaction or blast kills the beat-2 enemy instantly: still advances.
- Hearts never reach 0 inside the tutorial.
- A returning player (already coached) never sees it unless they open "How to play".

### Task 1: `src/tutorial.js` (tests: `tests/tutorial.test.js`)
**Produces:**
- `TUTORIAL_KEY`, `BEATS` (ids in order), `startTutorial(game)` → tut, `tutorialTick(tut, game, dt)` → tut.
- `noteFor(tut)` → `{ id, text, anchor: { kind: "player" | "enemy" | "pod" | "hearts" | "screen", id? } }`.

**Beats:** swim → enemy → dash → hearts → pod → pick → reel → done.

**Tests:**
- Play the whole script on a real `createGame(TUTORIAL_KEY, createStorage())`.
- The beat-2 enemy spawns inside the nominal view.
- 3 enemies spawn for the dash beat.
- The pod lands within 80 units of the diver.
- Hearts are never below 2.
- No scheduled pod or challenge appears.
- The run is deterministic.

### Task 2: `src/ui/tutorial-notes.js`
- `showTutorialNotes(root, { onSkip, onDone })` → `{ update(note, pos), destroy }`.
- One hand-written note plus an arrow at `pos` (DOM px).
- A screen-anchored note sits at the top, above the reel cards.
- The done beat shows a "START TODAY'S DIVE" button.

### Task 3: `main.js` wiring
- `?tutorial` mode: auto-dive, auto-release a fixed starter, skip the floor card, tag "ORIENTATION · UNRANKED", no hint toasts.
- Signing the intake form with `coached: false` goes to `?tutorial`.
- "How to play" goes to `?tutorial`.
- Finishing or skipping saves `coached: true` and returns to `/`.
- Remove `coaching.js`, `startCoaching` and its test.

### Task 4: Gates and a full browser playthrough at phone width
