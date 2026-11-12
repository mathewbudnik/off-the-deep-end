import { test } from "node:test";
import assert from "node:assert/strict";
import { OCTANTS, octantOf, createFacing, stepFacing, dirOf, HYSTERESIS, HOLD, TURN_STEP } from "../src/render/facing.js";

const deg = (d) => (d * Math.PI) / 180;

test("octants: screen y points down, so +90 deg is south", () => {
  assert.equal(OCTANTS[octantOf(0)], "e");
  assert.equal(OCTANTS[octantOf(deg(90))], "s");
  assert.equal(OCTANTS[octantOf(deg(-90))], "n");
  assert.equal(OCTANTS[octantOf(deg(180))], "w");
  assert.equal(OCTANTS[octantOf(deg(45))], "se");
  assert.equal(OCTANTS[octantOf(deg(-135))], "nw");
});

test("five drawn directions; the left three mirror the right", () => {
  assert.deepEqual(dirOf("sw"), { dir: "se", flip: true });
  assert.deepEqual(dirOf("w"), { dir: "e", flip: true });
  assert.deepEqual(dirOf("nw"), { dir: "ne", flip: true });
  assert.deepEqual(dirOf("s"), { dir: "s", flip: false });
  assert.deepEqual(dirOf("n"), { dir: "n", flip: false });
});

test("hysteresis: an aim wobbling just past a boundary does not flip the body (M-1)", () => {
  const f = createFacing(0); // facing e
  for (let i = 0; i < 40; i++) stepFacing(f, deg(i % 2 ? 22.5 + HYSTERESIS - 2 : 22.5 + 3), 0.02);
  assert.equal(OCTANTS[f.oct], "e");
  for (let i = 0; i < 20; i++) stepFacing(f, deg(22.5 + HYSTERESIS + 3), 0.02);
  assert.equal(OCTANTS[f.oct], "se");
});

test("hold: a new octant is kept at least HOLD seconds before the next change (M-1)", () => {
  const f = createFacing(0);
  stepFacing(f, deg(45), TURN_STEP); // to se
  assert.equal(OCTANTS[f.oct], "se");
  stepFacing(f, deg(0), 0.01);
  assert.equal(OCTANTS[f.oct], "se", "too soon to turn back");
  stepFacing(f, deg(0), HOLD);
  assert.equal(OCTANTS[f.oct], "e");
});

test("turn-through: s to n steps through the octants between, one per TURN_STEP (M-2)", () => {
  const f = createFacing(deg(90)); // s
  const seen = [];
  for (let i = 0; i < 12; i++) { stepFacing(f, deg(-90), TURN_STEP); seen.push(OCTANTS[f.oct]); }
  assert.equal(seen.at(-1), "n");
  const path = seen.filter((o, i) => o !== seen[i - 1]);
  assert.equal(path.length, 4, path.join(","));
  for (let i = 1; i < path.length; i++) {
    const a = OCTANTS.indexOf(path[i - 1]), b = OCTANTS.indexOf(path[i]);
    assert.ok([1, 7].includes((b - a + 8) % 8), "one octant at a time");
  }
});

test("hold and turn timings are short enough to feel instant", () => {
  assert.ok(HOLD <= 0.1 && TURN_STEP <= 0.05 && HYSTERESIS >= 10 && HYSTERESIS <= 15);
});
