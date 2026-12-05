// The bulkhead (fight plan stages 3 and 4, 2026-12-04): a lab event that shuts a door across the room for a few seconds, after a warning.
// It is a temporary wall, so it obeys every wall rule; it is gone when the event ends, however it ends.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { mulberry } from "../src/rng.js";
import { ARENA, createWorld, spawnEnemy, startTier, update } from "../src/world.js";
import { CHALLENGE_DEFS, CHALLENGE_TYPES, EVENT_MAX, challengeSchedule, startChallenge } from "../src/challenges.js";
import { TIER_SECONDS } from "../src/waves.js";
import { landPod } from "../src/pods.js";
import { skipCue } from "./skip-cue.js";

const STILL = { mx: 0, my: 0, dash: false }, B = CHALLENGE_DEFS.bulkhead;
const quiet = (tier = 3) => {
  const w = createWorld({ ...buildDay("2026-10-27"), props: true }, new Map(), mulberry(1));
  startTier(w, tier); skipCue(w);
  w.enemies = []; w.props = []; w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0 }; w.spawnAcc = 0;
  w.challenges = w.challenges.map(() => []); w.podSpecs = [];
  w.player.x = 225; w.player.y = 400; w.player.hp = w.player.maxHp = 4; w.iframes = 0;
  return w;
};
const seal = (w) => { startChallenge(w, { tier: w.tier, type: "bulkhead", at: 0, reward: "heal" }); return w.challenge.door; };
const run = (w, s, input = STILL) => { for (let t = 0; t < s - 1e-9; t += 0.05) { update(w, 0.05, input); w.shots = []; } };

test("the bulkhead is in the event pool, pays a heal and fits the window", () => {
  assert.ok(CHALLENGE_TYPES.includes("bulkhead"));
  assert.equal(B.goal, "NO HITS WHILE SEALED");
  assert.ok(B.warn + B.hold <= EVENT_MAX.bulkhead && EVENT_MAX.bulkhead <= 12);
  const days = Array.from({ length: 365 }, (_, i) => buildDay(new Date(2026, 0, 1 + i).toISOString().slice(0, 10)).seedKey);
  let seen = 0;
  for (const k of days) for (const s of challengeSchedule(k).flat()) if (s.type === "bulkhead") { seen++; assert.equal(s.reward, "heal"); }
  assert.ok(seen > 0);
});

test("a door is marked across the room near the diver, and is only solid after the warning", () => {
  const w = quiet(), door = seal(w);
  assert.equal(door.w, ARENA.w);
  assert.ok(Math.abs((door.y + door.h / 2) - 400) >= B.off - 1 && Math.abs((door.y + door.h / 2) - 400) <= B.off + 1);
  assert.equal(w.walls.includes(door), false, "open during the warning");
  run(w, B.warn + 0.1);
  assert.equal(w.walls.includes(door), true);
});

test("once shut, the diver cannot cross it, and a mutant on the far side cannot reach or be shot", () => {
  const w = quiet(), door = seal(w), up = door.y < 400 ? -1 : 1;
  run(w, B.warn + 0.1);
  const far = spawnEnemy(w, "swarmer", 1, 1); far.x = 225; far.y = door.y + door.h / 2 + up * 60; far.hp = far.maxHp = 1000; // placed once the door is shut
  for (let i = 0; i < 60; i++) { update(w, 0.05, { mx: 0, my: up, dash: i % 12 === 0 }); }
  assert.ok(up < 0 ? w.player.y >= door.y + door.h : w.player.y <= door.y, `the diver stayed on its side: y ${w.player.y}`);
  assert.equal(far.hp, 1000);
  assert.ok(up < 0 ? far.y <= door.y : far.y >= door.y + door.h, "and so did the mutant");
  assert.equal(w.player.hp, 4);
});

test("the door lifts when the event ends: won at the end of the hold, with the heal", () => {
  const w = quiet(), door = seal(w);
  w.player.hp = 3;
  run(w, B.warn + B.hold + 0.2);
  assert.equal(w.challenge.status, "won");
  assert.equal(w.walls.includes(door), false);
  assert.equal(w.player.hp, 4);
});

test("a hit while the door is shut loses the reward, and the door still stays shut for its full time", () => {
  const w = quiet(), door = seal(w);
  w.player.hp = 3;
  run(w, B.warn + 0.5);
  const e = spawnEnemy(w, "swarmer", 1, 1); e.x = w.player.x; e.y = w.player.y; e.hp = e.maxHp = 1e6; // it bites once
  run(w, 0.2);
  assert.equal(w.player.hp, 2);
  w.enemies = [];
  assert.equal(w.challenge.status, "active", "the event runs on");
  assert.equal(w.walls.includes(door), true, "and the door stays shut");
  run(w, B.hold);
  assert.equal(w.challenge.status, "failed");
  assert.equal(w.walls.includes(door), false);
  assert.equal(w.player.hp, 2, "no heal");
});

test("a hit during the warning, before the door shuts, does not count", () => {
  const w = quiet(), door = seal(w);
  w.player.hp = 3;
  const e = spawnEnemy(w, "swarmer", 1, 1); e.x = w.player.x; e.y = w.player.y; e.hp = e.maxHp = 1e6;
  run(w, 0.2);
  w.enemies = [];
  assert.equal(w.player.hp, 2);
  run(w, B.warn + B.hold + 0.2);
  assert.equal(w.challenge.status, "won");
  assert.equal(w.player.hp, 3, "the heal");
  assert.ok(door);
});

test("a floor that ends with the door shut does not keep it; floor 2's own wall is untouched by a bulkhead coming and going", () => {
  const w = quiet(), door = seal(w);
  run(w, B.warn + 0.2);
  w.tierT = TIER_SECONDS - 0.1; run(w, 0.3);
  assert.equal(w.walls.includes(door), false);
  const two = quiet(2), own = [...two.walls], d2 = seal(two);
  run(two, B.warn + B.hold + 0.2);
  assert.deepEqual(two.walls, own);
  assert.equal(two.walls.includes(d2), false);
});

test("while the door is shut a pod lands on the diver's side", () => {
  const w = quiet(), door = seal(w);
  run(w, B.warn + 0.1);
  const side = (q) => q.y < door.y;
  for (let i = 0; i < 20; i++) {
    const cands = Array.from({ length: 6 }, (_, j) => ({ x: 40 + ((i * 37 + j * 71) % 370), y: 40 + ((i * 53 + j * 131) % 720) }));
    const pod = landPod(w, { tier: 3, index: 0, at: 0, candidates: cands }, [{ id: "x" }]);
    assert.equal(side(pod), side(w.player), `pod at ${pod.x},${pod.y}`);
    w.pod = null;
  }
});
