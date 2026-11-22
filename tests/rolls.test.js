import { test } from "node:test";
import assert from "node:assert/strict";
import { createVisit, visitRolls } from "../src/ui/rolls.js";

const pick = (banked, ending = "tierClear") => ({ state: "pick", resumeState: "floorEnd", ending, world: { banked: Array(banked).fill({}) } });

test("a floor end with two banked pods and a reel is one visit of four rolls", () => {
  const v = createVisit();
  assert.deepEqual(v.step(pick(2)), { at: 1, of: 4, reel: true, first: true, last: false });
  assert.deepEqual(v.step(pick(1)), { at: 2, of: 4, reel: true, first: false, last: false });
  assert.deepEqual(v.step(pick(0)), { at: 3, of: 4, reel: true, first: false, last: false });
  assert.deepEqual(v.step({ state: "reel", world: {} }), { at: 4, of: 4, reel: true, first: false, last: true });
});

test("leaving the visit resets the count, so the next floor end starts a new visit", () => {
  const v = createVisit();
  v.step(pick(1));
  assert.equal(v.step({ state: "door", world: {} }), null);
  assert.deepEqual(v.step({ state: "reel", world: {} }), { at: 1, of: 1, reel: true, first: true, last: true });
});

test("the boss floor's banked pods end the visit without a reel", () => {
  assert.deepEqual(visitRolls(pick(1, "finalClear")), { left: 2, reel: false });
  const v = createVisit();
  assert.deepEqual(v.step(pick(0, "finalClear")), { at: 1, of: 1, reel: false, first: true, last: true });
});

test("a pod opened mid-fight in endless is not a visit", () => {
  assert.deepEqual(visitRolls({ state: "pick", resumeState: "endless", world: { banked: [] } }), { left: 0, reel: false });
  assert.equal(createVisit().step({ state: "fight", world: {} }), null);
});

test("a banked pod whose items are all at level 3 is skipped by the game, so it is not counted as a roll", () => {
  const owned = new Map([["a", 3], ["b", 3], ["c", 1]]);
  const game = { state: "pick", resumeState: "floorEnd", ending: "tierClear", world: { owned, banked: [{ offers: ["a", "b"] }, { offers: ["b", "c"] }] } };
  assert.deepEqual(visitRolls(game), { left: 3, reel: true }); // this pod, the pod with c, the reel
});
