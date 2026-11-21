// The HUD's live liquid (playtest 2026-11-19): hearts drain and refill, and the diver's moves slosh it, then it settles.
import test from "node:test";
import assert from "node:assert/strict";
import { sloshStep, liquidFor, heartPops, SLOSH } from "../src/render/liquid.js";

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

test("the XP tube's slosh state is stepped once per sim time", () => {
  const w = { t: 1, player: { x: 0, hp: 5 } };
  const a = liquidFor(w);
  w.t = 1.1; w.player.x = 0; liquidFor(w);
  w.t = 1.2; w.player.x = 20;
  assert.equal(liquidFor(w), a);
  assert.notEqual(a.tilt, 0, "starting to move tilts it");
});

// Mathew 2026-11-20: hearts behave like Hollow Knight's masks. A heal (or a new heart) pops its slot; nothing pops on the first frame.
test("heartPops: a refilled or new heart pops and settles; the hearts you start with don't", () => {
  const st = {};
  assert.deepEqual(heartPops(st, ["full", "empty"], 0), [1, 1], "no pop on the first frame");
  const p = heartPops(st, ["full", "full", "full"], 1);
  assert.equal(p[0], 1); assert.equal(p[1], 0, "the healed heart pops"); assert.equal(p[2], 0, "a new heart pops");
  assert.equal(heartPops(st, ["full", "full", "full"], 5)[1], 1, "and settles");
});
