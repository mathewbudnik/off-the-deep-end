import { test } from "node:test";
import assert from "node:assert/strict";
import { coachSteps, coachState, COACH_START } from "../src/ui/coaching.js";
import { createWorld, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { mulberry } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

test("coach notes name the subject", () => {
  const s = coachSteps("7729");
  assert.deepEqual(s.map((x) => x.id), ["move", "aim", "enemy", "dash"]);
  assert.equal(s[0].text, "this is you, 7729. drag anywhere to swim.");
});

test("coaching advances move -> aim -> enemy -> dash, then is done", () => {
  let s = COACH_START;
  s = coachState(s, { t: 1, moved: 10, nearest: null, dashed: false });
  assert.equal(s.stepIndex, 0);
  s = coachState(s, { t: 2, moved: 45, nearest: null, dashed: false });
  assert.equal(s.stepIndex, 1);
  s = coachState(s, { t: 3, moved: 60, nearest: 300, dashed: false });
  assert.equal(s.stepIndex, 1); // aim stays up 2 s
  s = coachState(s, { t: 4.1, moved: 60, nearest: 300, dashed: false });
  assert.equal(s.stepIndex, 2);
  s = coachState(s, { t: 4.5, moved: 60, nearest: 100, dashed: false });
  assert.equal(s.stepIndex, 3);
  s = coachState(s, { t: 5, moved: 60, nearest: 100, dashed: true });
  assert.equal(s.done, true);
});

test("the enemy note times out after 4 s with no enemy near", () => {
  const s = coachState({ stepIndex: 2, stepT: 10, done: false }, { t: 14.1, moved: 99, nearest: 500, dashed: false });
  assert.equal(s.stepIndex, 3);
});

test("a held world keeps its floor timer and spawns still, but the diver swims", () => {
  const w = createWorld(buildDay("2026-10-28"), new Map(), mulberry(1));
  skipCue(w);
  w.hold = true;
  const t0 = w.tierT, n0 = w.enemies.length, x0 = w.player.x;
  for (let i = 0; i < 20; i++) update(w, 0.05, { mx: 1, my: 0, dash: false });
  assert.equal(w.tierT, t0);
  assert.equal(w.enemies.length, n0);
  assert.ok(w.player.x > x0);
});
