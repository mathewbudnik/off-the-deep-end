# Playtest Fixes (Slice 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the confirmed 2026-11-01 playtest bugs without changing the item pool.

**Architecture:** Five small, independent fixes in existing modules. Each one has a failing test first, then the smallest change.

**Tech Stack:** Vanilla JS ES modules, `node --test`, `tools/verify_build.mjs`.

**Spec:** `docs/2026-11-01-item-pipeline-design.md` §5.2, §7.1, §9, §10 slice 1.

## Global Constraints
- Same day + same picks → same outcome. New randomness comes from `rngFor(seedKey, …)` only.
- No emojis in game text. Card text stays one line.
- Existing balance bounds may not be loosened.

## Review Focus
- Endless boss tiers get no challenge (the regular boss floor has none either).
- A challenge still running when an endless tier ends is failed, like on regular floors.
- The grace window never shortens i-frames that are already longer.
- A level-3 card has no next level: show only the current numbers.
- Slow is capped at 90% in combat, so the card must show the capped value.

---

### Task 1: Boss bar empties right to left
**Files:** Modify `src/render/draw.js` (boss HUD); Test `tests/draw.test.js`
- [ ] Failing test: export `bossSegmentX(i, seg, gap)` and assert layer 0 is the rightmost segment (`bossSegmentX(0) > bossSegmentX(2)`).
- [ ] Implement `bossSegmentX(i, seg, gap) = 40 + (2 - i) * (seg + gap)` and use it in the HUD loop. Draw the current segment's fill anchored left, so it shrinks toward the left.
- [ ] Run `node --test tests/draw.test.js` → PASS.

### Task 2: Challenges run in endless
**Files:** Modify `src/challenges.js`, `src/world.js` (`rollEndlessTier`, `scheduleEvents`, endless tier end); Test `tests/challenges.test.js`
**Produces:** `endlessChallenges(seedKey: string, tier: number): Spec[]` returns one seeded spec on a non-boss tier, or `[]` on an endless boss tier.
- [ ] Failing tests:
  - `endlessChallenges` is deterministic and returns one spec whose window ends by `EVENT_END_LIMIT`.
  - A world in endless tier 7 starts a challenge once `tierT` passes the spec's `at`.
- [ ] Implement:
  - `rollEndlessTier` fails any active challenge (`endTierChallenge`), then sets `world.challenges[tier - 1]` and `world.eventNext = 0`.
  - Remove the `world.endless` early return in `scheduleEvents`.
- [ ] Run `node --test tests/challenges.test.js tests/world.test.js` → PASS.

### Task 3: 1.5 s grace after a mid-fight pick
**Files:** Modify `src/game.js` (`game.takePick`, endless reward resume); Test `tests/game.test.js`
**Produces:** `PICK_GRACE = 1.5` exported from `src/game.js`.
- [ ] Failing test: after `game.takePick`, `world.iframes >= 1.5`, and a world that already has longer i-frames keeps them.
- [ ] Implement `w.iframes = Math.max(w.iframes, PICK_GRACE)` in both resume paths.
  - Reels need no grace: the floor card's 3-2-1 already freezes the field.
- [ ] Run `node --test tests/game.test.js` → PASS.

### Task 4: Real level numbers on every card and in the tooltip
**Files:** Modify `src/ui/augment-copy.js` (`cardLine`, new `effectLine`), `src/ui/lab.js` (`showTip`); Test `tests/augment-copy.test.js`
**Produces:**
- `effectLine(id: string, lvl: number, next?: number): string`: the item's rule with the numbers it really uses at `lvl`. With `next`, each changing number prints as `a→b`.
- `cardLine(id, level)` uses it for every kind.
**Assertions:**
- `effectLine("fountain-fangs", 1)` contains `8 kills`; `cardLine("fountain-fangs", 2)` contains `5→4`.
- `cardLine("bloodlust-meter", 1)` contains `1→1.6%`.
- `cardLine("frostbite-fang", 2)` shows the slow capped at 90%.
- Every one of the 49 ids at levels 0–2 yields a line with no `undefined`/`NaN`.
- `cardLine(id, 3)` prints no arrow.
**Tooltip:** shows `effectLine` at the current level (Lv1 if not owned), then one line per later level, then the flavor. The old `headline` is no longer shown.
- [ ] Run `node --test` → PASS.

### Task 5: Verify and commit
- [ ] `node --test` (773+ pass) and `node tools/verify_build.mjs` (10/10).
- [ ] Commit to `v2/stage-1` with the design doc and this plan.
