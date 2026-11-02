import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { mulberry } from "../src/rng.js";
import { createWorld, spawnEnemy, startTier, update, onBeam } from "../src/world.js";
import { ENEMY_TYPES, SPECIALS, tierPlan } from "../src/waves.js";
import { skipCue } from "./skip-cue.js";

const STILL = { mx: 0, my: 0, dash: false };
const fresh = (tier = 3) => {
  const w = createWorld(buildDay("2026-10-27"), new Map(), mulberry(1));
  if (tier > 1) startTier(w, tier);
  skipCue(w);
  w.enemies = []; w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0 }; w.spawnAcc = 0;
  w.challenges = w.challenges.map(() => []); w.podSpecs = [];
  w.player.x = 225; w.player.y = 400; w.player.hp = w.player.maxHp = 5; w.iframes = 0;
  return w;
};
const place = (w, type, x, y) => { const e = spawnEnemy(w, type, 1, 1); e.x = x; e.y = y; e.hp = e.maxHp = 1e6; return e; };
// The diver auto-fires; dropping its darts each step keeps placed enemies unhit (no flinch pausing their timers).
const run = (w, s, input = STILL) => { for (let t = 0; t < s - 1e-9; t += 0.05) { update(w, 0.05, input); w.shots = []; } };

test("specials unlock by floor: spitter from 2, eel from 3, puffer from 4, with a live cap", () => {
  const key = "2026-10-27";
  assert.equal(tierPlan(key, 1).specialRate(0), 0);
  assert.deepEqual(Object.keys(tierPlan(key, 2).specialMix), ["spitter"]);
  assert.deepEqual(Object.keys(tierPlan(key, 3).specialMix), ["spitter", "eel"]);
  assert.deepEqual(Object.keys(tierPlan(key, 4).specialMix), ["spitter", "eel", "puffer"]);
  for (let t = 2; t <= 6; t++) assert.ok(tierPlan(key, t).specialCap >= 2 && tierPlan(key, t).specialCap <= 4, `tier ${t}`);
  assert.deepEqual(SPECIALS.map((s) => s.type), ["spitter", "eel", "puffer"]);
});

test("a full floor never holds more specials than its cap", () => {
  const w = createWorld(buildDay("2026-10-27"), new Map(), mulberry(1));
  startTier(w, 5); skipCue(w); w.bonusMaxHp = 1e9; w.player.hp = 1e9;
  let most = 0;
  for (let t = 0; t < 24; t += 0.05) {
    update(w, 0.05, STILL);
    most = Math.max(most, w.enemies.filter((e) => SPECIALS.some((s) => s.type === e.type)).length);
  }
  assert.ok(most >= 1 && most <= w.plan.specialCap, `most ${most}, cap ${w.plan.specialCap}`);
});

test("spitter: stops in range, spits slow shots at the player, backs off when crowded, never hurts by touch", () => {
  const w = fresh(), def = ENEMY_TYPES.spitter;
  const e = place(w, "spitter", 225, 400 - def.range * 0.6);
  run(w, def.fireEvery + 0.1);
  assert.ok(w.enemyShots.length >= 1, "it fired");
  assert.ok(w.enemyShots[0].vy > 0, "toward the player (below it)");
  const y0 = e.y;
  e.y = 400 - def.keep * 0.5;
  run(w, 0.5);
  assert.ok(e.y < 400 - def.keep * 0.5, "backed off");
  w.enemyShots = []; e.x = 225; e.y = 402; e.fireT = 99; w.iframes = 0; const hp = w.player.hp;
  run(w, 0.1);
  assert.equal(w.player.hp, hp, "no touch damage");
  assert.ok(y0 < 400);
});

test("eel: the line tracks, then locks before firing; the beam hurts only on the line, and a dash passes through", () => {
  const w = fresh(), B = ENEMY_TYPES.eel.beam;
  const e = place(w, "eel", 225, 400 - B.range * 0.7);
  run(w, 0.1);
  assert.equal(e.mode, "aim");
  w.player.x += 20; // still tracking: the line follows
  run(w, 0.1);
  assert.ok(onBeam(e, B, w.player), "tracked the move");
  run(w, B.windup - B.lock - 0.1);
  assert.ok(e.modeT <= B.lock, "locked now");
  w.player.x += 40; // step off the locked line
  run(w, B.windup + B.fire);
  assert.equal(w.player.hp, 5, "dodged by moving off the line");
  const w2 = fresh(), e2 = place(w2, "eel", 225, 400 - B.range * 0.7);
  run(w2, B.windup + 0.2);
  assert.equal(e2.mode, "beam"); assert.equal(w2.player.hp, 3, "standing on the line costs two hearts (§12.1)");
  const w3 = fresh(), e3 = place(w3, "eel", 225, 400 - B.range * 0.7);
  run(w3, B.windup - 0.05);
  update(w3, 0.05, { mx: 1, my: 0, dash: true }); // dashing across the line: i-frames cover the crossing, then the diver is clear of it
  run(w3, B.fire, { mx: 1, my: 0, dash: false });
  assert.equal(w3.player.hp, 5);
  assert.ok(e3.mode === "recover" || e3.mode === "beam");
});

test("puffer: swells, then rings out burst.n evenly spaced shots", () => {
  const w = fresh(4), B = ENEMY_TYPES.puffer.burst;
  place(w, "puffer", 225, 200);
  run(w, B.every + 0.05);
  assert.equal(w.enemyShots.length, B.n);
  const angles = w.enemyShots.map((s) => Math.atan2(s.vy, s.vx)).sort((a, b) => a - b);
  for (let i = 1; i < angles.length; i++) assert.ok(Math.abs(angles[i] - angles[i - 1] - (2 * Math.PI) / B.n) < 1e-6);
  for (const s of w.enemyShots) assert.ok(Math.abs(Math.hypot(s.vx, s.vy) - B.speed) < 1e-6);
});
