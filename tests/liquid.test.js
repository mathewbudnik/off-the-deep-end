// The HUD's live liquid (playtest 2026-11-19): hearts drain and refill, and the diver's moves slosh it, then it settles.
import test from "node:test";
import assert from "node:assert/strict";
import { sloshStep, heartLevels, heartSurface, liquidFor, SLOSH } from "../src/render/liquid.js";

test("speeding up tilts the liquid the other way, then it rings down to level", () => {
  const st = sloshStep({ vx: 0 }, 0, 1 / 60);
  for (let i = 0; i < 6; i++) sloshStep(st, 140, 1 / 60); // the diver starts running right
  assert.ok(st.tilt < 0, `tilts back against the push (${st.tilt})`);
  assert.ok(Math.abs(st.tilt) <= SLOSH.max);
  for (let i = 0; i < 600; i++) sloshStep(st, 140, 1 / 60);
  assert.ok(Math.abs(st.tilt) < 0.01 && Math.abs(st.tv) < 0.05, "settles at a steady run");
});

test("a hit kicks the liquid even when standing still", () => {
  const st = sloshStep({ vx: 0 }, 0, 1 / 60, true);
  assert.notEqual(st.tilt, 0);
});

test("a lost heart drains over a moment and a healed one refills, never jumping", () => {
  let lv = heartLevels([1, 1], ["full", "empty"], 1 / 60);
  assert.equal(lv[0], 1);
  assert.ok(lv[1] < 1 && lv[1] > 0.5, "drains, not gone at once");
  for (let i = 0; i < 90; i++) lv = heartLevels(lv, ["full", "empty"], 1 / 60);
  assert.ok(lv[1] < 0.01, "empty after a second and a half");
  lv = heartLevels(lv, ["full", "full"], 1 / 60);
  assert.ok(lv[1] > 0 && lv[1] < 0.5, "refills gradually");
});

test("the surface: lower as the level falls, higher on the side the liquid tilts to", () => {
  assert.ok(heartSurface(32, 64, 0.2, 0, 0) > heartSurface(32, 64, 1, 0, 0));
  assert.ok(heartSurface(60, 64, 1, 1, 0) < heartSurface(4, 64, 1, 1, 0), "tilt right: the right side rises");
});

test("the hearts and the XP tube share one state, stepped once per sim time", () => {
  const w = { t: 1, player: { x: 0, hp: 5 } };
  const a = liquidFor(w, ["full", "full"]);
  w.t = 1.1; w.player.x = 20;
  liquidFor(w); // the XP tube reads first
  const b = liquidFor(w, ["full", "empty"]);
  assert.equal(a, b);
  assert.ok(b.levels[1] < 1, "the heart still drains on the frame the tube stepped the slosh");
});
