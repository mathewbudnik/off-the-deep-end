// Plant and Charge, Sentry Spawn, Possession Spores (docs/2026-11-07-defense-utility-items-design.md round 5, ported 2026-11-19).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, refreshStats, update } from "../src/world.js";
import { onKill } from "../src/combat.js";
import { getAugment } from "../src/augments.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60, idle = { mx: 0, my: 0, dash: false };
const quiet = (owned) => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map(owned), rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = []; w.fireT = -1e9;
  refreshStats(w); w.player.hp = w.player.maxHp;
  return w;
};
const run = (w, s, input = idle) => { for (let t = 0; t < s; t += DT) { w.tierT = 0; update(w, DT, input); } };

test("plant and charge: standing still charges damage up; moving drains it", () => {
  const w = quiet([["plant-and-charge", 1]]);
  const base = w.stats.damage;
  run(w, getAugment("plant-and-charge").time + 0.1);
  assert.equal(w.plant, 1);
  assert.ok(Math.abs(w.stats.damage - base * (1 + getAugment("plant-and-charge").mods.damagePct)) < 1e-6, "the full bonus at full charge");
  run(w, 0.5, { mx: 1, my: 0, dash: false });
  assert.equal(w.plant, 0);
});

test("sentry spawn: standing still grows a turret, at most n, and they shoot", () => {
  const w = quiet([["sentry-spawn", 1]]);
  run(w, 1.1);
  assert.equal(w.effects.filter((q) => q.kind === "sentry").length, 1);
  run(w, 2);
  assert.equal(w.effects.filter((q) => q.kind === "sentry").length, 1, "never two in one spot");
  run(w, 0.4, { mx: 1, my: 0, dash: false }); run(w, 1.1);
  assert.equal(w.effects.filter((q) => q.kind === "sentry").length, 2);
  Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + 120, y: w.player.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  run(w, 2);
  assert.ok(w.events.damage.some((e) => e.source === "augment"));
});

test("possession spores: a kill may rise as a ghost ally, capped, never from a boss", () => {
  const w = quiet([["possession-spores", 1]]);
  w.rng = () => 0;
  for (let i = 0; i < 8; i++) onKill(w, Object.assign(spawnEnemy(w, "swarmer", 1, 1), { hp: 0 }), "hit");
  assert.equal(w.effects.filter((q) => q.kind === "ghost").length, getAugment("possession-spores").hooks[0].cap);
  assert.ok(w.events.mythic.some((m) => m.sheet === "fx/spore_rise"));
  w.effects = [];
  onKill(w, Object.assign(spawnEnemy(w, "swarmer", 1, 1), { type: "boss", hp: 0 }), "hit");
  assert.equal(w.effects.length, 0);
});
