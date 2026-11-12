# Intro pacing: a pick that counts and a death that builds — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Slow the intro dive's two big moments (Mathew's playtest, 2026-11-08): the pod pick gets a quiet run-up, a no-click-through hold and a "try it" beat; the horde builds in three readable stages instead of an ambush.

**Architecture:** All pacing lives in the intro script (`src/tutorial.js`), which already drives a real game on `TUTORIAL_KEY`. The pick screen (`showReel` in `src/ui/lab.js`) gains one option, `holdMs`, used only by the intro, and the intro turns its auto-pick off. The radio strip (`src/ui/tutorial-notes.js`) learns the new beats. The pick screen's look is untouched: Mathew is designing a new DOSE / pneumatic-tube pick screen that will replace it.

**Tech Stack:** plain ES modules, DOM, `node --test`.

**Spec:** Mathew's approval in chat (2026-11-08) of the proposal below; base design `docs/2026-11-07-onboarding-intro-design.md` §5 (updated by Task 1).

## Global Constraints

- Node `export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"`; `node --test` with exactly one allowed baseline failure (`tests/main-board.test.js` "main: a ticket that answers after 10 s of the run is ignored"); benchmark (`node -e 'import("./src/harness.js").then(({simulateRun})=>{let t=0,k=0;for(const s of [1,2,3,5,7,11,13,17,19,23]){const r=simulateRun("2026-10-27","synergy",s);if(r.tierReached>=3)t++;k+=r.kills}console.log(t+"/10 tier3+, kills "+k)})'`) prints 10/10.
- Nothing may change a daily run: every change is on `TUTORIAL_KEY`, behind `world.intro`, or behind an option that defaults to today's behaviour.
- Determinism: no `Math.random` / `Date` in the script.
- No invented player-facing or screen-reader text. Vey's lines, exact (the owner's current lines, as in `VEY_LINES`):
  - swim `drag on the left side of the screen to swim. try it now.`
  - enemy `something's coming. your gun shoots the closest enemy on its own, so just keep moving.`
  - dash `tap the right side of the screen to dash. you can't be hurt while dashing, so use it to get out of trouble.`
  - hearts `your hearts are in the top left. getting hit costs hearts. lose all five and the dive is over.`
  - pod `that's a supply pod. swim into it to open it.`
  - pick `pick one item. you keep it for the whole dive. hold a card to read what it does.`
  - tryit `your item is working now. try it out on these.`
  - descent `""`
  - door `this is deck 6, the bottom of the station. i'm behind that door.`
  - horde `they're coming through the door. keep moving and fight back.`
  - swarm `more are coming from the vents. hold on as long as you can.`
  - ring `""`
  - end `""` (the death is silent)
- The new beats order: `BEATS = ["swim", "enemy", "dash", "hearts", "pod", "pick", "tryit", "descent", "door", "horde", "swarm", "ring", "end"]`.
- During fight beats the radio strip (and the skip inside it) sits in the top slot, never at the bottom where players tap to dash; only the door and pick beats use the low/pick slots (the silent end stays in the top slot) (as today).

## Review Focus

1. **A player who freezes when the door opens** survives at least 20 s of horde, then dies. (Task 1 test.)
2. **A player who dodges perfectly** still dies by `HORDE_MAX_S + 1` (35 + 1 s). (Task 1 test, extending today's.)
3. **Tapping fast on the intro's pick screen** can't take a card before `holdMs` has passed, and the intro's pick never auto-picks. Daily reels behave exactly as before. (Task 2 tests.)
4. **The "try it" beat never stalls:** if the player's item or gun can't finish the three enemies, the beat still ends by `TRYIT_MAX_S`. (Task 1 test.)
5. **Skip mid-horde** still goes straight to the report (the strip and skip stay in the top slot during horde, swarm and ring). (Task 3 screenshot.)

---

### Task 1: The script — quiet pod, "try it", a three-stage horde

**Files:** Modify `src/tutorial.js`; Test `tests/tutorial.test.js`; Docs `docs/2026-11-07-onboarding-intro-design.md` §5 (beat table and the horde paragraph).

**Interfaces:**
- Produces: the new `BEATS` and `VEY_LINES` (Global Constraints); constants `TRYIT_N = 3, TRYIT_MAX_S = 10, HORDE_STAGE1_S = 8, HORDE_STAGE2_S = 23, HORDE_MAX_S = 35, SWARM_WAVE_S = 3`; `HEARTS_FLOOR_HORDE = 3` (the hearts floor during horde and swarm: you can't lose more than about half the suit until the ring). `tut.hordeT` keeps counting across horde → swarm → ring. `taughtHint` unchanged.
- Remove `HORDE_WAVE_S` and `HORDE_RING_S` (replaced).

- [ ] **Step 1: Failing tests** (update the existing ones that pin the old beats and timings):
  - `the intro teaches one thing at a time, in order`: the new BEATS.
  - `vey's lines are exact`: every line above, including the three new ones; descent and ring `""`.
  - `the pod lands on a quiet field`: entering the `pod` beat leaves `w.enemies.length === 0`.
  - `after the pick, the diver tries the dose on a few slow enemies`: back in `fight` after the pick, the beat is `tryit` with `TRYIT_N` live enemies placed in view; when they're dead the beat becomes `descent`; with no input and no kills it still becomes `descent` by `TRYIT_MAX_S + 0.1` s; the hearts floor (2) still holds during `tryit`.
  - `stage 1 is a fair fight`: from the door opening, during the first `HORDE_STAGE1_S` the script spawns exactly one small, slow pack (4 swarmers, speedMult ≤ 0.5) from `DOOR_AT`, beat `horde`.
  - `stage 2 grows from the door and the side vents`: at `HORDE_STAGE1_S` the beat becomes `swarm`; two `breach` events with sides `left` and `right` are pushed; waves arrive every `SWARM_WAVE_S` from the door and both side vents; each wave is larger than the last.
  - `the suit holds at three hearts until the ring`: during horde and swarm an idle diver's hp never drops below `HEARTS_FLOOR_HORDE`; at `HORDE_STAGE2_S` the beat becomes `ring`, the closing ring spawns and the floor is lifted.
  - `a diver who freezes lives at least 20 seconds`: idle input from the door opening; still alive at horde 20 s; dying/result by `HORDE_MAX_S + 1`.
  - Keep (update numbers): `nobody survives the horde, even dashing every chance` (by `HORDE_MAX_S + 1`), the backstop test, determinism (dash at ~frame 60 of the horde, compare through the death), the existing early-beat tests.
- [ ] **Step 2:** `node --test tests/tutorial.test.js` → FAIL.
- [ ] **Step 3: Implement.**
  - `hearts` → `pod`: when the pod drops, clear `w.enemies` (the field goes quiet).
  - `pick` → `tryit` (not straight to descent): when back in `fight`, place `TRYIT_N` swarmers in view at the same distance and slowness as `pack` (speedMult 0.35, hpMult 3); enter `descent` when they're all dead or after `TRYIT_MAX_S`; then clear the field and hold as the descent does today.
  - `door` → `horde` (stage 1): push the top breach, spawn one pack of 4 swarmers at `DOOR_AT` (spread ±40 px, speedMult 0.45, hpMult 2); hearts floor `HEARTS_FLOOR_HORDE`.
  - `horde` → `swarm` at `HORDE_STAGE1_S`: push `breach` events at `{ side: "left", x: 20, y: DOOR_AT.y + 120 }` and `{ side: "right", x: ARENA.w - 20, y: DOOR_AT.y + 120 }`; every `SWARM_WAVE_S` wave `k` spawns `3 + k` at the door and `1 + k` at each vent (speedMult `min(1.3, 0.6 + 0.1k)`, hpMult `2 + k`); hearts floor `HEARTS_FLOOR_HORDE`.
  - `swarm` → `ring` at `HORDE_STAGE2_S`: the closing ring (16 at radius 120, as today), waves continue, no hearts floor; at `HORDE_MAX_S` an alive diver's hp is set to 0. Any beat → `end` when `game.state` leaves `fight`.
  - Update the file header comment, and the design doc §5 beat table and horde paragraph to describe the three stages and the new lines.
- [ ] **Step 4:** `node --test` (only the baseline), benchmark 10/10.
- [ ] **Step 5:** Commit `feat(onboarding): the intro gives the pick room and builds the horde in stages`.

### Task 2: The intro's pick can't be clicked through

**Files:** Modify `src/ui/lab.js` (`showReel`), `src/main.js` (the intro's pick call, `reelOpts` or the pick branch). Test `tests/lab.test.js` (or the existing reel tests — find them).

**Interfaces:** `showReel(root, { …, holdMs = 0 }, onPick)`: when `holdMs > 0`, a tap or click can't choose a card until `holdMs` ms after the cards finish revealing; long-press to read still works at once. Pure helper to test: `export const canChoose = ({ revealing, sinceReveal, holdMs }) => !revealing && sinceReveal >= holdMs`.

- [ ] **Step 1: Failing tests:** `canChoose` truth table (revealing → false; `sinceReveal < holdMs` → false; equal or more → true; `holdMs` 0 → true once revealed).
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement** `holdMs` in `showReel` using `canChoose`. In `src/main.js`, the intro's pod pick passes `autoPick: false` and `holdMs: 1500`; every other caller is unchanged (defaults keep daily behaviour).
- [ ] **Step 4:** `node --test` (only the baseline).
- [ ] **Step 5:** Commit `feat(onboarding): the intro's pick waits for Vey and never picks for you`.

### Task 3: The radio strip knows the new beats; phone check

**Files:** Modify `src/ui/tutorial-notes.js` (`stripSlot`). Test `tests/tutorial-notes.test.js`.

- [ ] **Step 1: Failing test:** `stripSlot` returns `"top"` for `tryit`, `horde`, `swarm` and `ring`; `"pick"` for `pick`; `"low"` for `door` and `end` (unchanged).
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** `node --test` (only the baseline); benchmark 10/10.
- [ ] **Step 5: Phone check** at 390×844 on `?sim&fresh&tutorial` (headless Chrome + the CDP driver, as before): the quiet pod beat, the pick screen (cards can't be taken in the first 1.5 s; no auto-pick after 8 s), the tryit beat with its line and three enemies, stage 1 (small pack, "they heard the door."), stage 2 (side vents burst, "that's not all of them."), the ring, the silent death, the report; skip pressed mid-swarm goes to the report. Screenshot each (`pace-*.png`).
- [ ] **Step 6:** Commit `feat(onboarding): Vey's strip follows the new intro beats`.
