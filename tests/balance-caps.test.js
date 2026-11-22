// Balance caps from the 2026-11-22 pass (Mathew: fast daily runs, depth 30+ extremely hard; docs/2026-11-22-endless-outlier-audit.md).
import test from "node:test";
import assert from "node:assert/strict";
import { applyDamage, bossLayerMultiplier, BOSS_SOAK } from "../src/combat.js";
import { buildStats, DASH_CD_FLOOR } from "../src/augments.js";
import { createBoss } from "../src/bosses.js";
import { RUPTURE_DMG_CAP } from "../src/status.js";

function makeWorld(owned = []) {
  const map = new Map(owned.map((o) => (Array.isArray(o) ? o : [o, 1])));
  return { t: 0, lastKillHealT: -Infinity, rng: () => 0.99, player: { x: 0, y: 0, hp: 5, maxHp: 5, xp: 0, level: 1 }, owned: map, stats: buildStats(map, 1),
    enemies: [], effects: [], helpers: [], events: { firstReaction: null, seen: new Set(), damage: [], kills: [], blasts: [] }, kills: 0 };
}

test("a rupture burst never deals more than RUPTURE_DMG_CAP x your damage, even on a huge or exposed foe", () => {
  const w = makeWorld(), e = { id: 1, type: "lunger", x: 0, y: 0, hp: 1e9, maxHp: 1e9, radius: 8, xp: 1, status: { exposed: { until: 10, mult: 2 } } };
  applyDamage(w, e, 0.35 * e.maxHp, { source: "rupture" });
  assert.equal(1e9 - e.hp, RUPTURE_DMG_CAP * w.stats.damage);
  const hp = e.hp;
  applyDamage(w, e, 100, { source: "hit" });
  assert.equal(hp - e.hp, 300, "other damage still takes the exposure");
});

test("a boss layer takes full damage up to BOSS_SOAK.perSec of its max hp a second, the rest at BOSS_SOAK.over", () => {
  const w = makeWorld(), boss = createBoss("sentinel", 1, 1);
  const e = { id: 9, type: "boss", x: 0, y: 0, hp: boss.hp, maxHp: boss.maxHp, radius: 20, boss, status: {} };
  const max = boss.maxHp, budget = BOSS_SOAK.perSec * max, m = bossLayerMultiplier(w.owned, boss.layer).mult;
  applyDamage(w, e, (budget * 2) / m, { source: "hit" }); // twice the budget after the layer matchup
  assert.ok(Math.abs((max - boss.hp) - (budget + budget * BOSS_SOAK.over)) < 1e-6, "past the budget it soaks");
  w.t += 1; // a second later the budget is back
  const hp = boss.hp;
  applyDamage(w, e, budget / 2 / m, { source: "hit" });
  assert.ok(Math.abs((hp - boss.hp) - budget / 2) < 1e-6);
});

test("dashing is capped: the cooldown floor is Bubble Bladder L3 alone, so stacking dash cards buys no faster dashes", () => {
  assert.ok(Math.abs(DASH_CD_FLOOR - buildStats(new Map([["bubble-bladder", 3]]), 1).dashCd) < 1e-9);
  const s = buildStats(new Map([["fizzy-legs", 3], ["bubble-bladder", 3], ["last-gasp-glory", 3]]), 1);
  assert.equal(s.dashCd, DASH_CD_FLOOR);
});
