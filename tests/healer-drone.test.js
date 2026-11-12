// Healer Drone (Mathew 2026-11-11; provisional, after Risk of Rain 2's Healing Drone and Isaac's support familiars): a drone circles the
// diver and every `every` s hands out the next boon in a fixed rotation (DRONE_BOONS): a shield that blocks one hit, a fire-rate boost,
// +1 heart, a damage boost. Fixed, never random, so every diver's day plays the same.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, refreshStats, update, DRONE_BOONS } from "../src/world.js";
import { getAugment } from "../src/augments.js";
import { effectLine } from "../src/ui/augment-copy.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60, idle = { mx: 0, my: 0, dash: false };
const DRONE = getAugment("healer-drone");
const quiet = (lvl = 1) => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map([["healer-drone", lvl]]), rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = [];
  refreshStats(w); w.player.hp = w.player.maxHp;
  return w;
};
const step = (w) => { w.tierT = 0; update(w, DT, idle); }; // the floor never ends under the test
const run = (w, s) => { for (let i = 0; i < Math.round(s / DT); i++) step(w); };

test("the rotation is shield, fire rate, heart, damage, and repeats", () => {
  assert.deepEqual(DRONE_BOONS, ["shield", "rally", "heart", "fury"]);
  const w = quiet();
  const seen = [], got = new Set();
  for (let i = 0; i < Math.round(DRONE.every[0] * 5 / DT) + 2; i++) {
    step(w);
    for (const m of w.events.mythic) if (m.sheet.startsWith("fx/drone_") && !got.has(m)) { got.add(m); seen.push(m.sheet.slice(9)); }
  }
  assert.deepEqual(seen, ["shield", "rally", "heart", "fury", "shield"]);
});

test("the drone's shield blocks one hit of any size, then it's gone", () => {
  const w = quiet();
  run(w, DRONE.every[0] + 0.05);
  assert.equal(w.droneShield, true);
  const hp = w.player.hp;
  const e = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x, y: w.player.y, speedMult: 0 });
  run(w, 0.1);
  assert.equal(w.player.hp, hp, "the shield took the hit");
  assert.equal(w.droneShield, false);
  e.dead = true;
});

test("the heart boon restores one heart", () => {
  const w = quiet();
  run(w, DRONE.every[0] * 2 + 0.05);
  w.player.hp = w.player.maxHp - 2;
  run(w, DRONE.every[0]);
  assert.equal(w.player.hp, w.player.maxHp - 1);
});

test("the fire-rate and damage boosts last boostDur seconds, by level", () => {
  for (const lvl of [1, 3]) {
    const w = quiet(lvl), base = { ...w.stats }, gap = DRONE.every[lvl - 1], pct = DRONE.boost[lvl - 1];
    run(w, gap * 2 + 0.05); // shield, then rally
    assert.ok(Math.abs(w.stats.fireRate / base.fireRate - (1 + pct)) < 1e-6, `rally at Lv${lvl}`);
    run(w, DRONE.boostDur);
    assert.equal(w.stats.fireRate, base.fireRate, "rally fades");
    run(w, gap * 2 - DRONE.boostDur); // heart, then fury
    assert.ok(Math.abs(w.stats.damage / base.damage - (1 + pct)) < 1e-6, `fury at Lv${lvl}`);
  }
});

test("levels shorten the gap between boons", () => {
  assert.ok(DRONE.every[2] < DRONE.every[1] && DRONE.every[1] < DRONE.every[0]);
  assert.match(effectLine("healer-drone", 1, 2), /^Every 8→7s /);
  assert.doesNotMatch(effectLine("healer-drone", 3), /undefined|NaN/);
});

test("Mini-Me Maker's helpers show each shot: a tracer from the helper to its target", () => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map([["mini-me-maker", 1]]), rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; refreshStats(w);
  const e = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + 60, y: w.player.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  const h = { x: w.player.x, y: w.player.y, life: 8, f: 1 };
  w.helpers.push(h);
  const tracers = new Set();
  for (let i = 0; i < 120; i++) {
    update(w, DT, idle);
    for (const b of w.events.blasts) if (b.kind === "arc" && b.helper && b.x2 === e.x && b.y2 === e.y) tracers.add(b);
  }
  assert.ok(tracers.size >= 2, `tracers: ${tracers.size}`);
  assert.ok(h.firedT > 0, "the helper remembers when it fired, for its muzzle flash");
});
