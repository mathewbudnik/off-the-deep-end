import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, startOvertime, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { TIER_SECONDS, FINAL_TIER, OVERTIME_MAX_SECONDS } from "../src/waves.js";
import { applyDamage } from "../src/combat.js";

const DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };
const make = (owned = new Map([["rage-juice", 1], ["smoldering-spit", 1]])) => {
  const day = buildDay("2026-10-24");
  return createWorld(day, owned, rngFor(day.seedKey, "run"));
};
// God build: world.bonusMaxHp is added to stats.maxHp every frame, so the player survives everything.
const god = (w) => { w.bonusMaxHp = 1e9; update(w, DT, idle); w.player.hp = w.player.maxHp; return w; };
const run = (w, seconds, input = idle) => { for (let i = 0; i < seconds / DT && w.state === "fight"; i++) update(w, DT, input); };

test("two identical worlds stay in lockstep for 600 frames", () => {
  const a = make(), b = make();
  for (let i = 0; i < 600; i++) { update(a, DT, idle); update(b, DT, idle); }
  assert.equal(a.enemies.length, b.enemies.length);
  assert.equal(a.player.hp, b.player.hp);
  assert.equal(a.wallet.coins, b.wallet.coins);
});

test("a surviving world reaches tierClear after TIER_SECONDS", () => {
  const w = god(make());
  run(w, TIER_SECONDS + 1);
  assert.equal(w.state, "tierClear");
  assert.ok(w.tierT >= TIER_SECONDS);
});

test("kills award coins and xp", () => {
  const w = god(make());
  run(w, 20);
  assert.ok(w.kills > 0);
  assert.ok(w.wallet.coins > 0);
  assert.ok(w.player.xp > 0);
  assert.ok(w.events.damage.length <= 300);
});

test("an unprotected player eventually dies", () => {
  const w = make(new Map());
  for (let tier = 1; tier < FINAL_TIER && w.state !== "dead"; tier++) {
    startTier(w, tier);
    run(w, TIER_SECONDS + 1);
  }
  assert.equal(w.state, "dead");
  assert.ok(w.tier < FINAL_TIER);
});

test("startTier resets the tier clock, heals and clears enemies", () => {
  const w = god(make());
  run(w, 10);
  w.player.hp = 5;
  startTier(w, 2);
  assert.equal(w.tier, 2);
  assert.equal(w.tierT, 0);
  assert.equal(w.state, "fight");
  assert.equal(w.enemies.length, 0);
  assert.equal(w.player.hp, w.player.maxHp);
});

test("final tier needs the boss dead for finalClear", () => {
  const w = god(make());
  startTier(w, FINAL_TIER);
  run(w, TIER_SECONDS + 5);
  assert.equal(w.state, "fight");
  const boss = w.enemies.find((e) => e.type === "boss");
  assert.ok(boss, "boss spawned");
  applyDamage(w, boss, 1e12, { source: "augment" });
  update(w, DT, idle);
  assert.equal(w.state, "finalClear");
  assert.equal(w.clearTime, w.runTime);
});

test("overtime hard cap kills even a god build by OVERTIME_MAX_SECONDS", () => {
  const w = god(make());
  startOvertime(w);
  for (let i = 0; i < (OVERTIME_MAX_SECONDS + 5) / 0.05 && w.state === "fight"; i++) update(w, 0.05, idle);
  assert.equal(w.state, "dead");
  assert.ok(w.overtimeT >= OVERTIME_MAX_SECONDS && w.overtimeT < OVERTIME_MAX_SECONDS + 1);
});

test("dash moves the player quickly and respects cooldown", () => {
  const w = make();
  const x0 = w.player.x;
  update(w, DT, { mx: 1, my: 0, dash: true });
  for (let i = 0; i < 5; i++) update(w, DT, { mx: 1, my: 0, dash: false });
  assert.ok(w.player.x - x0 > 20);
  assert.ok(w.dashT > 0);
});
