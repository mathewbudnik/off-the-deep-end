import { test } from "node:test";
import assert from "node:assert/strict";
import { xpForLevel, levelFromXp, levelStats, xpForKill } from "../src/progression.js";
import { buildStats, baseStats } from "../src/augments.js";

test("xpForLevel follows round(20 * level^1.5)", () => {
  assert.equal(xpForLevel(2), Math.round(20 * 2 ** 1.5));
  assert.equal(xpForLevel(6), Math.round(20 * 6 ** 1.5));
});

test("levelFromXp starts at level 1 and advances at thresholds", () => {
  assert.equal(levelFromXp(0), 1);
  assert.equal(levelFromXp(xpForLevel(2)), 2);
  assert.equal(levelFromXp(xpForLevel(2) - 1), 1);
  assert.equal(levelFromXp(xpForLevel(6)), 6);
});

test("levelStats adds nothing at level 1", () => {
  const s = levelStats(1);
  assert.equal(s.damagePct ?? 0, 0);
  assert.equal(s.maxHp ?? 0, 0);
});

test("levelStats at level 6 is +20% damage and +30 maxHp", () => {
  const s = levelStats(6);
  assert.ok(Math.abs(s.damagePct - 0.2) < 1e-9);
  assert.equal(s.maxHp, 30);
});

test("buildStats at level 6 with no augments", () => {
  const st = buildStats(new Map(), 6, {});
  assert.equal(st.damage, 12);
  assert.equal(st.maxHp, 130);
  assert.deepEqual(buildStats(new Map(), 1, {}), baseStats());
});

test("xpForKill reads xp from objects and defaults by enemy type", () => {
  assert.equal(xpForKill({ xp: 7 }), 7);
  assert.equal(xpForKill("swarmer"), 1);
  assert.equal(xpForKill("runner"), 2);
  assert.equal(xpForKill("tank"), 5);
  assert.equal(xpForKill("shooter"), 3);
  assert.equal(xpForKill("boss"), 50);
  assert.equal(xpForKill("mystery"), 1);
});
