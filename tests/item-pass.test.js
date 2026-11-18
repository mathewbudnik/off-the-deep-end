// Item pass (docs/2026-11-11-item-pass-design.md): kill blasts with their own verbs (I1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, refreshStats, update } from "../src/world.js";
import { onKill, applyDamage, gilded, GILD_SHARD_RANGE } from "../src/combat.js";
import { getAugment } from "../src/augments.js";
import { createBoss, bossForDay } from "../src/bosses.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60, idle = { mx: 0, my: 0, dash: false };
const quiet = (owned) => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map(owned), rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = [];
  refreshStats(w); w.player.hp = w.player.maxHp;
  return w;
};
const foe = (w, x, y, over = {}) => Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x, y, hp: 1e6, maxHp: 1e6, speedMult: 0, ...over });
const blasts = (w) => w.events.blasts.filter((b) => b.kind === "blast");

test("Pocket Boom: a kill bursts and shoves the survivors straight away from it", () => {
  const w = quiet([["pocket-boom", 1]]);
  const dead = foe(w, 200, 300, { hp: 0 });
  const near = foe(w, 220, 300);
  onKill(w, dead, "hit");
  assert.equal(blasts(w).length, 1);
  assert.ok(near.hp < 1e6, "the burst hurt it");
  assert.equal(near.x, 220 + getAugment("pocket-boom").hooks[0].levels[0].shove);
  assert.equal(near.y, 300);
});

test("Pocket Boom grows by level: radius, damage and shove", () => {
  const L = getAugment("pocket-boom").hooks[0].levels;
  for (const k of ["radius", "dmgMult", "shove"]) assert.ok(L[0][k] < L[1][k] && L[1][k] < L[2][k], k);
});

test("Midas: a kill gilds up to n nearby foes (never a boss), with no blast ring", () => {
  const w = quiet([["midas-apocalypse", 1]]);
  const H = getAugment("midas-apocalypse").hooks[0];
  const dead = foe(w, 200, 300, { hp: 0 });
  const ring = Array.from({ length: H.n + 2 }, (_, i) => foe(w, 200 + 20 + i * 5, 300));
  const boss = foe(w, 195, 300); boss.boss = createBoss(bossForDay("2026-10-24"), 1);
  const far = foe(w, 200 + H.radius + 60, 300);
  onKill(w, dead, "hit");
  assert.equal(ring.filter((e) => gilded(w, e)).length, H.n);
  assert.ok(!gilded(w, boss) && !gilded(w, far));
  assert.equal(blasts(w).length, 0, "Midas is no longer a ring");
});

test("Midas: a gilded foe is held still and takes x mult damage until the gold wears off", () => {
  const w = quiet([["midas-apocalypse", 1]]);
  const H = getAugment("midas-apocalypse").hooks[0];
  const t = foe(w, 220, 300, { speedMult: 1 });
  onKill(w, foe(w, 200, 300, { hp: 0 }), "hit");
  assert.ok(gilded(w, t));
  const twin = foe(w, 380, 300, { speedMult: 1 }); // the same foe, not gilded
  const at = (e) => [e.x, e.y], [t0, w0] = [at(t), at(twin)], moved = (e, [x, y]) => Math.hypot(e.x - x, e.y - y);
  for (let i = 0; i < 30; i++) update(w, DT, idle);
  assert.ok(moved(t, t0) < 0.25 * moved(twin, w0), `held: ${moved(t, t0)} vs ${moved(twin, w0)}`);
  const plain = foe(w, 400, 700);
  const a = applyDamage(w, t, 10, { source: "augment" }).amount, b = applyDamage(w, plain, 10, { source: "augment" }).amount;
  assert.equal(a, b * H.mult);
  for (let i = 0; i < H.dur / DT; i++) update(w, DT, idle);
  assert.ok(!gilded(w, t), "the gold wears off");
});

test("Midas: a gilded foe that dies shatters into shards at the nearest foes", () => {
  const w = quiet([["midas-apocalypse", 1]]);
  const H = getAugment("midas-apocalypse").hooks[0];
  const t = foe(w, 220, 300);
  onKill(w, foe(w, 200, 300, { hp: 0 }), "hit");
  for (const e of w.enemies) if (e !== t && !e.dead) { e.dead = true; }
  const targets = Array.from({ length: H.shards + 1 }, (_, i) => foe(w, 220 + 30 + i * 10, 300));
  const out = foe(w, 220 + GILD_SHARD_RANGE + 60, 300);
  w.events.mythic.length = 0;
  t.hp = 0; onKill(w, t, "hit");
  assert.equal(w.events.mythic.filter((m) => m.sheet === "fx/gild_shard").length, H.shards);
  assert.equal(targets.filter((e) => e.hp < 1e6).length, H.shards, "one shard per foe, nearest first");
  assert.equal(out.hp, 1e6);
  assert.ok(w.events.mythic.some((m) => m.sheet === "fx/midas_burst"), "the gold coins burst");
});

// I2b, I2c (Mathew 2026-11-11): Rage Juice is a rage after a hit; Battle Scars turns hearts lost into crit for the run.
test("Rage Juice: for 3 s after a heart is lost the diver hits harder, fires faster and swims faster, then it fades", () => {
  const w = quiet([["rage-juice", 2]]);
  w.bonusMaxHp = 0;
  const calm = { ...w.stats };
  Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x, y: w.player.y, speedMult: 0 });
  for (let i = 0; i < 10 && w.heartsLost === 0; i++) update(w, DT, idle);
  assert.ok(w.heartsLost > 0, "the bite landed");
  w.enemies = [];
  update(w, DT, idle);
  assert.ok(Math.abs(w.stats.damage - calm.damage * 1.45) < 1e-9 && Math.abs(w.stats.speed - calm.speed * 1.3) < 1e-9, "L2: +45% damage, +30% speed");
  for (let i = 0; i < 3 / DT + 2; i++) update(w, DT, idle);
  assert.equal(w.stats.damage, calm.damage, "the rage fades after 3 s");
});

test("Battle Scars: every heart lost this run adds crit for good, up to its cap", () => {
  const w = quiet([["battle-scars", 1]]);
  const c0 = w.stats.crit, a = getAugment("battle-scars");
  w.heartsLost = 2; update(w, DT, idle);
  assert.ok(Math.abs(w.stats.crit - (c0 + 2 * a.mods.crit)) < 1e-9);
  w.heartsLost = 99; update(w, DT, idle);
  assert.ok(Math.abs(w.stats.crit - (c0 + a.cap * a.mods.crit)) < 1e-9, "capped");
});
