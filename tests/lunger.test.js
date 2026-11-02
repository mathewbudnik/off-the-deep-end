import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, update as stepWorld, onLungePath } from "../src/world.js";
import { ENEMY_TYPES } from "../src/waves.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60;
const update = (w, dt, input) => { w.shots.length = 0; stepWorld(w, dt, input); }; // player shots would flinch the lunger; these tests are about its own timers
const idle = { mx: 0, my: 0, dash: false };
const step = (w, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) update(w, DT, idle); };
// One immortal lunger at (180, 200), player at (180, 320), nothing else spawning.
const setup = () => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "run")));
  w.bonusMaxHp = 1e4; update(w, DT, idle);
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = [];
  w.player.hp = w.player.maxHp; w.player.x = 180; w.player.y = 320;
  const e = spawnEnemy(w, "lunger", 1, 1.5);
  e.x = 180; e.y = 200; e.hp = e.maxHp = 1e9;
  return { w, e };
};
const until = (w, e, mode) => { for (let i = 0; i < 600 && e.mode !== mode; i++) update(w, DT, idle); };

test("enters windup within range and stands still for 0.6 s", () => {
  const { w, e } = setup();
  step(w, 0.1);
  assert.equal(e.mode, "windup");
  const [x, y] = [e.x, e.y];
  step(w, 0.5);
  assert.deepEqual([e.x, e.y], [x, y]);
});

test("lunges along the direction locked when the windup starts", () => {
  const { w, e } = setup();
  until(w, e, "lunge");
  for (let i = 0; i < 15; i++) { w.player.x += 4; update(w, DT, idle); }
  assert.ok(Math.abs(e.x - 180) < 1);
  assert.ok(e.y > 200);
});

test("a lunge hit costs exactly two hearts, once", () => {
  const { w, e } = setup();
  until(w, e, "lunge");
  const hp = w.player.hp;
  until(w, e, "recover");
  assert.ok(e.hitThisLunge);
  assert.equal(hp - w.player.hp, 2); // a lunge costs two hearts whatever dmgMult is (§12.1: a heavy hit for a heavy tell)
});

test("after a miss it recovers for 0.9 s without moving, then chases", () => {
  const { w, e } = setup();
  until(w, e, "lunge");
  w.player.x = 300;
  until(w, e, "recover");
  const [x, y] = [e.x, e.y];
  assert.ok(!e.hitThisLunge);
  step(w, 0.85);
  assert.equal(e.mode, "recover");
  assert.deepEqual([e.x, e.y], [x, y]);
  until(w, e, "chase"); // still in range afterwards, so it winds up again on the next frame
  assert.equal(e.mode, "chase");
});

test("no contact dps while winding up", () => {
  const { w, e } = setup();
  e.x = 180; e.y = 315;
  const hp = w.player.hp;
  step(w, 0.3);
  assert.equal(e.mode, "windup");
  assert.equal(w.player.hp, hp);
});

test("sidestepping during the windup dodges the lunge", () => {
  const { w, e } = setup();
  step(w, 0.1);
  assert.equal(e.mode, "windup");
  w.player.x += 40; // off the locked line, still in front
  const hp = w.player.hp;
  until(w, e, "recover");
  assert.equal(w.player.hp, hp);
  assert.ok(Math.abs(e.x - 180) < 1, "it lunged straight down the old line");
});

test("the lunge never hits from the side: only a narrow strip along its path", () => {
  const { w, e } = setup();
  until(w, e, "lunge");
  const L = ENEMY_TYPES.lunger.lunge;
  assert.ok(onLungePath(e, L, { x: e.x, y: e.y + L.cone }));
  assert.ok(!onLungePath(e, L, { x: e.x + 30, y: e.y + 5 }), "beside it");
  assert.ok(!onLungePath(e, L, { x: e.x, y: e.y - 20 }), "behind it");
});
