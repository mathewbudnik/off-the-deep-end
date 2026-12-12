// Fight plan stage 4 (2026-12-04): rooms with shape in the world. Walls stop the diver, mutants, darts, enemy shots and the eel's beam;
// darts aim at the nearest mutant in sight and hold when none is; chasers steer round; nothing is placed inside a wall.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { mulberry } from "../src/rng.js";
import { ARENA, createWorld, spawnEnemy, startTier, update } from "../src/world.js";
import { ENEMY_TYPES, FINAL_TIER } from "../src/waves.js";
import { startChallenge } from "../src/challenges.js";
import { landPod } from "../src/pods.js";
import { pushOut, wallLayout } from "../src/walls.js";
import { skipCue } from "./skip-cue.js";

const KEY = "2026-10-27", STILL = { mx: 0, my: 0, dash: false };
const days = (n) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
const room = (tier, key = KEY) => { const w = createWorld({ ...buildDay(key), props: true }, new Map(), mulberry(1)); if (tier > 1) startTier(w, tier); return skipCue(w); };
// Floor 2 with nothing spawning and no props: its wall, and the widest piece of it.
const quiet = (tier = 2) => {
  const w = room(tier);
  w.enemies = []; w.props = []; w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0 }; w.spawnAcc = 0;
  w.challenges = w.challenges.map(() => []); w.podSpecs = [];
  w.player.hp = w.player.maxHp = 5; w.iframes = 0;
  const wall = [...w.walls].sort((a, b) => b.w - a.w)[0], mid = wall.x + wall.w / 2;
  return { w, wall, mid, above: wall.y - 40, below: wall.y + wall.h + 40 };
};
const place = (w, type, x, y, hp = 1e6) => { const e = spawnEnemy(w, type, 1, 1); e.x = x; e.y = y; e.hp = e.maxHp = hp; return e; };
const run = (w, s, input = STILL, keepShots = true) => { for (let t = 0; t < s - 1e-9; t += 0.05) { update(w, 0.05, input); if (!keepShots) w.shots = []; } };

test("walls are on floors 2, 4 and 5 of a game run, and nowhere else", () => {
  for (const tier of [2, 4, 5]) assert.deepEqual(room(tier).walls, wallLayout(buildDay(KEY).seedKey, tier, ARENA), `floor ${tier}`);
  for (const tier of [1, 3, FINAL_TIER]) assert.deepEqual(room(tier).walls, [], `floor ${tier}`);
  const bare = createWorld(buildDay(KEY), new Map(), mulberry(1)); startTier(bare, 2);
  assert.deepEqual(bare.walls, [], "a world made without the game's props has no walls");
});

test("the diver cannot swim or dash through a wall, at the bot's step size", () => {
  const { w, wall, mid, below } = quiet();
  w.player.x = mid; w.player.y = below;
  for (let i = 0; i < 80; i++) update(w, 0.05, { mx: 0, my: -1, dash: i % 10 === 0 });
  assert.ok(w.player.y >= wall.y + wall.h, `stopped under the wall at y ${w.player.y}, wall bottom ${wall.y + wall.h}`);
  assert.ok(w.dashCount >= 2, "it did dash");
});

test("darts stop at a wall, and the diver holds fire with no mutant in sight", () => {
  const { w, mid, above, below } = quiet();
  w.player.x = mid; w.player.y = below;
  const hidden = place(w, "swarmer", mid, above, 1000); hidden.stunT = 99;
  run(w, 1.5);
  assert.equal(hidden.hp, 1000);
  assert.equal(w.aimId, null, "nothing in sight: no target");
  assert.equal(w.shots.length, 0, "and no darts wasted on the wall");
});

test("darts go to the nearest mutant in sight, past a nearer one behind the wall", () => {
  const { w, mid, above, below } = quiet();
  w.player.x = mid; w.player.y = below;
  const hidden = place(w, "swarmer", mid, above, 1000), seen = place(w, "swarmer", mid, below + 150, 1000);
  hidden.stunT = seen.stunT = 99;
  run(w, 1.5);
  assert.equal(w.aimId, seen.id);
  assert.ok(seen.hp < 1000);
  assert.equal(hidden.hp, 1000);
});

test("an enemy shot dies in a wall, and the eel's beam stops at one", () => {
  const { w, wall, mid, above, below } = quiet();
  w.player.x = mid; w.player.y = below;
  w.enemyShots.push({ x: mid, y: wall.y - 6, vx: 0, vy: 105, dmg: 1, life: 5 });
  run(w, 1.5);
  assert.equal(w.enemyShots.length, 0);
  assert.equal(w.player.hp, 5);
  const eel = place(w, "eel", mid, above);
  Object.assign(eel, { mode: "beam", modeT: 0.4, bx: 0, by: 1 });
  run(w, 0.3);
  assert.equal(w.player.hp, 5, "the beam does not reach through");
  assert.ok(eel.beamLen < ENEMY_TYPES.eel.beam.length, "its drawn length is cut at the wall");
});

test("a lunge does not hit through a wall", () => {
  const { w, wall, mid } = quiet();
  w.player.x = mid; w.player.y = wall.y + wall.h + 9;
  const l = place(w, "lunger", mid, wall.y - 15);
  Object.assign(l, { mode: "lunge", modeT: 0.3, lx: 0, ly: 1, hitThisLunge: false });
  run(w, 0.3);
  assert.equal(w.player.hp, 5);
  assert.ok(l.y <= wall.y, "and its body stays on its own side");
});

test("a chaser behind the wall finds the way round to the diver", () => {
  const { w, wall, mid, above, below } = quiet();
  w.player.x = mid; w.player.y = below; w.bonusMaxHp = 1e9; w.player.hp = 1e9;
  const e = place(w, "swarmer", mid, above);
  run(w, 8, STILL, false);
  assert.ok(e.y > wall.y + wall.h, `it came round: y ${e.y}`);
});

test("across 60 days nothing on floors 2, 4 and 5 is placed inside a wall: the diver, props, pods, event markers, the brood", () => {
  for (const k of days(60)) for (const tier of [2, 4, 5]) {
    const w = room(tier, k), at = `${k} floor ${tier}`, clear = (q, r, what) => assert.deepEqual(pushOut(w.walls, q.x, q.y, r), { x: q.x, y: q.y }, `${at}: ${what} at ${Math.round(q.x)},${Math.round(q.y)} (a circle of ${r} overlaps no wall)`);
    clear(w.player, 8, "the diver");
    for (const q of w.props) clear(q, q.r, `a ${q.type}`);
    for (const e of w.enemies) if (e.type === "brood") clear(e, e.radius, "the brood");
    for (const spec of w.pods[tier - 1] ?? []) { clear(landPod(w, spec, [{ id: "x" }]), 20, "a pod"); w.pod = null; }
    for (const spec of w.challenges[tier - 1] ?? []) {
      startChallenge(w, spec);
      if (w.challenge.zone) clear(w.challenge.zone, 20, "the zone");
      for (const q of w.challenge.canisters ?? []) clear(q, 12, "a canister");
      if (w.vip) clear(w.vip, 10, "the drone");
      w.challenge = null; w.vip = null;
    }
  }
});
