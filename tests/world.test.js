import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, startEndless, update, spawnEnemy } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { TIER_SECONDS, FINAL_TIER, ENDLESS_BOSS_EVERY } from "../src/waves.js";
import { applyDamage } from "../src/combat.js";
import { coinScale } from "../src/economy.js";
import { ENEMY_TYPES } from "../src/waves.js";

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

const enterEndless = (w) => { startTier(w, FINAL_TIER); w.state = "finalClear"; startEndless(w); return w; };

test("endless tiers roll every 30 s without clearing enemies or healing", () => {
  const w = god(make());
  enterEndless(w);
  assert.equal(w.endless, true);
  assert.equal(w.tier, FINAL_TIER + 1);
  run(w, 10);
  const marker = { id: 9999, type: "swarmer", x: 5, y: 5, hp: 1e12, maxHp: 1e12, radius: 9, coins: 0, xp: 0, status: {}, dmg: 0 };
  w.enemies.push(marker);
  w.player.hp = w.player.maxHp - 100;
  const hp = w.player.hp;
  run(w, TIER_SECONDS - 10 + 0.1);
  assert.equal(w.tier, FINAL_TIER + 2);
  assert.ok(w.tierT < 1);
  assert.equal(w.state, "fight");
  assert.ok(w.enemies.includes(marker));
  assert.ok(w.player.hp <= hp);
  assert.ok(w.endlessT > TIER_SECONDS);
});

test("tier 13 is a boss tier: the counter holds until the boss dies, then state is bossClear", () => {
  const w = god(make());
  enterEndless(w);
  run(w, 5 * TIER_SECONDS + 0.5);
  assert.equal(w.tier, FINAL_TIER + ENDLESS_BOSS_EVERY);
  run(w, TIER_SECONDS * 2);
  assert.equal(w.tier, FINAL_TIER + ENDLESS_BOSS_EVERY);
  const boss = w.enemies.find((e) => e.type === "boss");
  assert.ok(boss, "boss spawned");
  applyDamage(w, boss, 1e12, { source: "augment" });
  update(w, DT, idle);
  assert.equal(w.state, "bossClear");
  assert.equal(w.bossesBeaten, 1);
  assert.equal(w.enemies.length, 0);
});

test("tier-8 boss sets bossesBeaten to 1", () => {
  const w = god(make());
  startTier(w, FINAL_TIER);
  run(w, TIER_SECONDS + 5);
  applyDamage(w, w.enemies.find((e) => e.type === "boss"), 1e12, { source: "augment" });
  update(w, DT, idle);
  assert.equal(w.state, "finalClear");
  assert.equal(w.bossesBeaten, 1);
});

test("endless cap rises after 180 s", () => {
  const w = god(make());
  enterEndless(w);
  const base = w.plan.cap;
  run(w, 100);
  assert.equal(w.cap, base);
  w.endlessT = 400;
  update(w, DT, idle);
  assert.equal(w.cap, base + 11);
});

test("endless enemies spawned after 180 s move faster than their base speed", () => {
  const w = god(make(new Map()));
  enterEndless(w);
  w.endlessT = 270;
  const e = spawnEnemy(w, "swarmer", 1, 1, 0);
  assert.ok(e.speedMult > 1);
  w.enemies = [e];
  e.x = w.player.x - 100; e.y = w.player.y;
  const x0 = e.x;
  update(w, DT, idle);
  assert.ok(e.x - x0 > ENEMY_TYPES.swarmer.speed * DT, `moved ${e.x - x0}`);
});

test("dash moves the player quickly and respects cooldown", () => {
  const w = make();
  const x0 = w.player.x;
  update(w, DT, { mx: 1, my: 0, dash: true });
  for (let i = 0; i < 5; i++) update(w, DT, { mx: 1, my: 0, dash: false });
  assert.ok(w.player.x - x0 > 20);
  assert.ok(w.dashT > 0);
});

test("ally shots (helpers, clones) scale with their level factor", () => {
  const dmg = (f) => {
    const w = god(make(new Map()));
    w.enemies = [{ id: 999, type: "swarmer", x: w.player.x + 20, y: w.player.y, hp: 1e9, maxHp: 1e9, radius: 9, coins: 0, xp: 0, status: {}, dmg: 0 }];
    w.helpers.push({ x: w.player.x, y: w.player.y, life: 10, f, fireT: 10 });
    w.events.damage.length = 0;
    update(w, DT, idle);
    return w.events.damage.filter((e) => e.source === "augment").reduce((s, e) => s + e.amount, 0);
  };
  assert.ok(dmg(2.2) > dmg(1) && dmg(1) > 0);
});

test("final tier always ends: an unkillable boss cannot stall the run past the backstop", () => {
  const w = make(new Map());
  w.bonusMaxHp = 1e6; // survives the normal final wave, not the escalation
  startTier(w, FINAL_TIER);
  w.player.hp = 1e9;
  const limit = TIER_SECONDS + 90 + 180;
  for (let i = 0; i < (limit + 5) / 0.05 && w.state === "fight"; i++) {
    for (const e of w.enemies) if (e.type === "boss") e.hp = e.maxHp = 1e12; // boss never dies
    update(w, 0.05, idle);
  }
  assert.equal(w.state, "dead");
  assert.ok(w.tierT <= limit, `final tier lasted ${w.tierT}s`);
});

test("finalClear removes the remaining enemies from the field", () => {
  const w = god(make());
  startTier(w, FINAL_TIER);
  god(w);
  w.tierT = TIER_SECONDS;
  w.bossSpawned = true;
  w.enemies = [{ id: 5, type: "swarmer", x: 10, y: 10, hp: 1e9, maxHp: 1e9, radius: 9, coins: 0, xp: 0, status: {}, dmg: 0 }];
  update(w, DT, idle);
  assert.equal(w.state, "finalClear");
  assert.equal(w.enemies.length, 0);
});

test("enemy count never exceeds world.cap", () => {
  const w = god(make());
  for (let tier = 1; tier <= 3; tier++) {
    startTier(w, tier);
    for (let i = 0; i < (TIER_SECONDS + 1) / DT && w.state === "fight"; i++) {
      update(w, DT, idle);
      assert.ok(w.enemies.length <= w.cap, `tier ${tier}: ${w.enemies.length} > ${w.cap}`);
    }
  }
});

test("a tier opens with burst enemies on its first frame", () => {
  const w = god(make());
  startTier(w, 2);
  update(w, DT, idle);
  assert.ok(w.enemies.length >= 5, String(w.enemies.length));
});

test("spawn positions do not depend on combat rng use", () => {
  const day = buildDay("2026-10-24");
  const a = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  const b = createWorld(day, new Map(), rngFor(day.seedKey, "other"));
  update(a, DT, idle); update(b, DT, idle);
  const pos = (w) => w.enemies.slice(0, 5).map((e) => [e.x, e.y]);
  assert.equal(a.enemies.length >= 5, true);
  assert.deepEqual(pos(a), pos(b));
});

test("tier-3 enemies carry coinScale(3) times their base coins", () => {
  const w = make();
  startTier(w, 3);
  for (const type of Object.keys(ENEMY_TYPES)) {
    const e = spawnEnemy(w, type, 1, 1);
    assert.equal(e.coins, Math.max(1, Math.round(ENEMY_TYPES[type].coins * coinScale(3))), type);
  }
  assert.equal(spawnEnemy(w, "lunger", 1, 1).coins, 3); // 2 x 1.44
});

test("killLog is trimmed to the last 64 kills", () => {
  const w = god(make());
  w.killLog.push(...Array.from({ length: 100 }, (_, i) => ({ t: i, id: i, near: 0 })));
  update(w, DT, idle);
  assert.equal(w.killLog.length, 64);
  assert.equal(w.killLog.at(-1).id, 99);
});

test("lungers spawn on top of the grunts from lungerFrom on, not instead of them", () => {
  const w = god(make());
  startTier(w, 4);
  w.cap = 1000;
  run(w, 10);
  assert.ok(w.enemies.some((e) => e.type === "lunger"));
  assert.ok(w.enemies.filter((e) => e.type !== "lunger").length >= 8, "grunts still spawn at their own rate");
});

test("a tier start sets world.tierStartT to world.t, also for an endless tier roll", () => {
  const w = make();
  assert.equal(w.tierStartT, w.t);
  run(w, 2);
  startTier(w, 2);
  assert.equal(w.tierStartT, w.t);
  assert.ok(w.t > 0);
  w.t += 5;
  startEndless(w);
  assert.equal(w.tierStartT, w.t);
  const tier = w.tier;
  w.tierT = TIER_SECONDS;
  update(w, DT, idle);
  assert.equal(w.tier, tier + 1);
  assert.equal(w.tierStartT, w.t);
});

test("player.moving and player.hurtT track input and damage", () => {
  const w = make(new Map());
  assert.equal(w.player.hurtT, Infinity);
  update(w, DT, idle);
  assert.equal(w.player.moving, false);
  update(w, DT, { mx: 1, my: 0, dash: false });
  assert.equal(w.player.moving, true);
  update(w, DT, idle);
  assert.equal(w.player.moving, false);
  spawnEnemy(w, "swarmer", 1, 1);
  const e = w.enemies[w.enemies.length - 1];
  e.x = w.player.x; e.y = w.player.y;
  update(w, DT, idle);
  assert.ok(w.player.hurtT < 0.2);
  w.enemies = []; w.enemyShots = [];
  run(w, 0.5);
  assert.ok(w.player.hurtT >= 0.2 && Number.isFinite(w.player.hurtT));
});

// Hit feedback: a clean world with one enemy and one shot aimed at it.
const feedbackWorld = (type, ex, ey) => {
  const w = god(make());
  w.enemies = []; w.shots = []; w.spawnAcc = 0; w.lungerAcc = 0; w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0 };
  w.player.x = 180; w.player.y = 600;
  const e = spawnEnemy(w, type, 1, 1, 0, 0);
  e.x = ex; e.y = ey; e.hp = e.maxHp = 1e6; e.speedMult = 0; // holds still unless stunned-movement is what is tested
  return { w, e };
};
const shootAt = (w, e, sx, sy) => { w.shots.push({ x: sx, y: sy, target: e }); w.fireT = -1e9; };

test("leftward movement faces and fires at the nearest living rightward target", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 600);
  const farther = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(farther, { x: 0, y: 600, speedMult: 0 });
  const dead = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(dead, { x: 170, y: 600, dead: true, speedMult: 0 });
  const x = w.player.x;
  w.fireT = 1 / w.stats.fireRate;
  update(w, DT, { mx: -1, my: 0, dash: false });
  assert.ok(w.player.x < x);
  assert.deepEqual(w.facing, [1, 0]);
  assert.equal(w.player.backpedaling, true);
  assert.equal(w.shots.length, 1);
  assert.equal(w.shots[0].target, e);
  assert.equal(w.shots[0].vx, 520);
  assert.equal(w.shots[0].vy, 0);
});

test("stationary facing tracks aim between shots and while firing", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 600);
  w.fireT = 0;
  update(w, DT, idle);
  assert.deepEqual(w.facing, [1, 0]);
  assert.equal(w.shots.length, 0);
  assert.equal(w.player.backpedaling, false);
  e.x = 180; e.y = 100;
  w.fireT = 1 / w.stats.fireRate;
  update(w, DT, idle);
  assert.deepEqual(w.facing, [0, -1]);
  assert.equal(w.player.moving, false);
  assert.equal(w.player.backpedaling, false);
  assert.equal(w.shots.length, 1);
  assert.equal(w.shots[0].vx, 0);
  assert.equal(w.shots[0].vy, -520);
});

test("backpedaling uses a negative movement-aim dot product and clears without input", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 600);
  update(w, 0, { mx: -0.5, my: -0.5, dash: false });
  assert.equal(w.player.backpedaling, true);
  update(w, 0, { mx: 0, my: -1, dash: false });
  assert.equal(w.player.backpedaling, false, "perpendicular strafe");
  update(w, 0, { mx: 1, my: 0, dash: false });
  assert.equal(w.player.backpedaling, false, "forward movement");
  update(w, 0, { mx: -1, my: 0, dash: false });
  assert.equal(w.player.backpedaling, true);
  update(w, DT, idle);
  assert.equal(w.player.backpedaling, false, "released movement");
  e.hp = 0;
  update(w, DT, { mx: -1, my: 0, dash: false });
  assert.equal(w.player.backpedaling, false, "no aim target");
});

test("dash motion and events stay leftward despite a rightward aim target", () => {
  for (const [mx, stationary] of [[-1, false], [-1, true], [-0.25, false], [-0.25, true]]) {
    const { w, e } = feedbackWorld("swarmer", 300, 600);
    update(w, DT, { mx, my: 0, dash: false });
    if (stationary) {
      for (let i = 0; i < 3; i++) update(w, DT, idle);
      assert.equal(w.player.backpedaling, false);
    }
    assert.deepEqual(w.facing, [1, 0]);
    const x = w.player.x, y = w.player.y;
    update(w, DT, { mx: stationary ? 0 : mx, my: 0, dash: true });
    assert.ok(Math.abs(w.player.x - (x - w.stats.speed * 3.2 * DT)) < 1e-9);
    assert.equal(w.player.y, y);
    assert.deepEqual(w.events.dash.at(-1), { x, y, dx: -1, dy: 0 });
    assert.deepEqual(w.facing, [1, 0]);
    assert.equal(w.player.backpedaling, !stationary);
    e.x = 0;
    const duringDash = w.player.x;
    update(w, DT, idle);
    assert.ok(w.player.x < duringDash, "released dash continues along movement");
    assert.deepEqual(w.facing, [-1, 0]);
    assert.equal(w.player.backpedaling, false);
  }
});

test("without targets facing follows current movement then remembers it when idle", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 600);
  update(w, DT, { mx: -1, my: 0, dash: false });
  assert.deepEqual(w.facing, [1, 0]);
  e.dead = true;
  update(w, DT, idle);
  assert.deepEqual(w.facing, [-1, 0]);
  update(w, DT, { mx: 0, my: 0.25, dash: false });
  assert.deepEqual(w.facing, [0, 1]);
  update(w, DT, idle);
  assert.deepEqual(w.facing, [0, 1]);
  assert.equal(w.player.backpedaling, false);
});

test("shot metadata starts empty and advances only on actual player fire", () => {
  const w = make(new Map());
  assert.equal(w.shotN, 0);
  assert.equal(w.lastShotT, -Infinity);
  assert.equal(w.player.backpedaling, false);
  w.spawnAcc = 0; w.lungerAcc = 0;
  w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0 };
  w.fireT = 1 / w.stats.fireRate;
  update(w, DT, idle);
  assert.equal(w.shotN, 0, "ready cooldown without a target");
  assert.equal(w.lastShotT, -Infinity);
  const e = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(e, { x: w.player.x + 100, y: w.player.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  update(w, DT, idle);
  assert.equal(w.shotN, 1);
  assert.equal(w.lastShotT, w.t);
  const firstT = w.lastShotT;
  update(w, DT, idle);
  assert.equal(w.shotN, 1, "cooldown frame");
  assert.equal(w.lastShotT, firstT);
  w.fireT = -1e9;
  update(w, 0.2, idle);
  assert.ok(w.events.damage.some((ev) => ev.source === "hit"), "traveling dart hits");
  assert.equal(w.shotN, 1, "projectile impact");
  assert.equal(w.lastShotT, firstT);
  w.fireT = 1 / w.stats.fireRate;
  update(w, 0.7, idle);
  assert.equal(w.shotN, 4, "each projectile in a multi-shot tick counts");
  assert.equal(w.lastShotT, w.t);
  assert.ok(w.lastShotT > firstT);
  const n = w.shotN, t = w.lastShotT;
  startTier(w, 2);
  assert.equal(w.shotN, n, "tier change preserves the run counter");
  assert.equal(w.lastShotT, t);
  w.state = "tierClear";
  update(w, 1, idle);
  assert.equal(w.shotN, n, "non-fight update");
  assert.equal(w.lastShotT, t);
});

test("ally fire and augment damage do not update player shot metadata", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 600);
  w.fireT = -1e9;
  w.helpers.push({ x: w.player.x, y: w.player.y, life: 10, fireT: 10 });
  w.effects.push({ kind: "clone", x: w.player.x, y: w.player.y, life: 10, fireT: 10 });
  update(w, DT, idle);
  assert.equal(w.events.damage.filter((ev) => ev.source === "augment").length, 2);
  applyDamage(w, e, 1, { source: "augment" });
  assert.equal(w.shotN, 0);
  assert.equal(w.lastShotT, -Infinity);
});

test("an invalid zero-length player shot does not update shot metadata", () => {
  const { w, e } = feedbackWorld("swarmer", 180, 600);
  w.fireT = 1 / w.stats.fireRate;
  update(w, 0, idle);
  assert.equal(w.shots.length, 0);
  assert.equal(w.shotN, 0);
  assert.equal(w.lastShotT, -Infinity);
  assert.ok(w.facing.every(Number.isFinite));
  assert.equal(e.hp, e.maxHp);
});

test("auto-fired darts keep their spawn velocity when the target moves", () => {
  const { w, e } = feedbackWorld("swarmer", 180, 100);
  w.fireT = 1;
  update(w, 0, idle);
  assert.equal(w.shots.length, 1);
  const shot = w.shots[0];
  assert.equal(shot.vx, 0);
  assert.equal(shot.vy, -520);
  w.fireT = -1e9;
  e.x = 280;
  update(w, 0.1, idle);
  assert.equal(shot.x, 180);
  assert.equal(shot.y, 548);
  assert.equal(shot.vx, 0);
  assert.equal(shot.vy, -520);
});

test("target death neither deletes nor retargets a traveling dart", () => {
  for (const replacement of [false, true]) {
    const { w, e } = feedbackWorld("swarmer", 300, 100);
    shootAt(w, e, 100, 100);
    update(w, 0.1, idle);
    const shot = w.shots[0];
    e.hp = 0; e.dead = true;
    if (replacement) {
      const other = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
      other.x = 100; other.y = 300; other.speedMult = 0;
    }
    update(w, 0.1, idle);
    assert.ok(w.shots.includes(shot));
    assert.equal(shot.x, 204);
    assert.equal(shot.y, 100);
  }
});

test("a swept dart hits the first living intercept even when it crosses the whole enemy", () => {
  const { w, e: target } = feedbackWorld("swarmer", 300, 100);
  const farther = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(farther, { x: 180, y: 100, speedMult: 0 });
  const dead = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(dead, { x: 30, y: 100, hp: 0, dead: true, speedMult: 0 });
  const first = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(first, { x: 100, y: 100, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  shootAt(w, target, 0, 100);
  update(w, 0.5, idle); // travels 260 units, beyond both intercepts
  assert.deepEqual(w.events.damage.filter((ev) => ev.source === "hit").map((ev) => ev.targetId), [first.id]);
  assert.equal(first.stunT, 0.08);
  assert.equal(first.x, 104);
  assert.equal(w.shots.length, 0);
});

test("swept collision orders circle entry points rather than enemy centers", () => {
  const { w, e: target } = feedbackWorld("swarmer", 300, 100);
  const grazing = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(grazing, { x: 100, y: 109, speedMult: 0 });
  const first = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(first, { x: 105, y: 100, speedMult: 0 });
  shootAt(w, target, 0, 100);
  update(w, 0.3, idle);
  assert.deepEqual(w.events.damage.filter((ev) => ev.source === "hit").map((ev) => ev.targetId), [first.id]);
});

test("a dart misses enemies outside its straight swept path", () => {
  const { w, e } = feedbackWorld("swarmer", 100, 110);
  w.fireT = -1e9;
  w.shots.push({ x: 0, y: 100, vx: 520, vy: 0, target: e });
  update(w, 0.3, idle);
  assert.equal(w.shots.length, 1);
  assert.equal(w.shots[0].x, 156);
  assert.equal(w.shots[0].y, 100);
  assert.equal(w.events.damage.filter((ev) => ev.source === "hit").length, 0);
});

test("legacy darts initialize direction once on their first tick", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 100);
  shootAt(w, e, 100, 100);
  const shot = w.shots[0];
  update(w, 0.1, idle);
  assert.equal(shot.x, 152);
  e.x = 300; e.y = 300;
  update(w, 0.1, idle);
  assert.equal(shot.x, 204);
  assert.equal(shot.y, 100);
  assert.equal(shot.vx, 520);
  assert.equal(shot.vy, 0);
});

test("darts expire after one arena diagonal of flight", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 100);
  w.fireT = -1e9;
  const diagonal = Math.hypot(360, 640);
  w.shots.push({ x: 0, y: 0, vx: 520 * 360 / diagonal, vy: 520 * 640 / diagonal, target: e });
  update(w, 1.4, idle);
  assert.equal(w.shots.length, 1);
  update(w, 0.02, idle);
  assert.equal(w.shots.length, 0);
});

test("an expiring dart cannot hit beyond its remaining lifetime", () => {
  const { w, e } = feedbackWorld("swarmer", 120, 100);
  w.fireT = -1e9;
  w.shots.push({ x: 100, y: 100, vx: 520, vy: 0, life: 0.01, target: e });
  update(w, 0.1, idle);
  assert.equal(w.shots.length, 0);
  assert.equal(w.events.damage.filter((ev) => ev.source === "hit").length, 0);
});

test("darts expire outside the arena margin before their lifetime ends", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 300);
  w.fireT = -1e9;
  w.shots.push({ x: 355, y: 100, vx: 520, vy: 0, target: e });
  update(w, 0.1, idle);
  assert.equal(w.shots.length, 0);
});

test("invalid dart directions expire safely without choosing another target", () => {
  const { w, e } = feedbackWorld("swarmer", 100, 100);
  w.fireT = -1e9;
  w.shots.push(
    { x: 100, y: 100, target: e },
    { x: 0, y: 100 },
    { x: 0, y: 100, vx: NaN, vy: 0, target: e },
    { x: 0, y: 100, vx: 0, vy: 0, target: e },
    { x: 0, y: 100, vx: Infinity, vy: 0, target: e },
  );
  update(w, 0.1, idle);
  assert.equal(w.shots.length, 0);
  assert.equal(w.events.damage.filter((ev) => ev.source === "hit").length, 0);
});

test("a shot hit stuns for 0.08 s and knocks back 4 units", () => {
  const { w, e } = feedbackWorld("swarmer", 100, 100);
  shootAt(w, e, 100, 105); // shot comes from below, so the push is up (-y)
  update(w, DT, idle);
  assert.ok(Math.abs(e.stunT - 0.08) < 1e-9);
  assert.ok(Math.abs(e.x - 100) < 1e-6 && Math.abs(e.y - 96) < 1e-6);
  for (let i = 0; i < 6; i++) update(w, DT, idle);
  assert.equal(e.stunT, 0);
});

test("a knocked-back enemy stays inside the arena", () => {
  const { w, e } = feedbackWorld("swarmer", 1, 1);
  shootAt(w, e, 6, 6);
  update(w, DT, idle);
  assert.equal(e.x, 0); assert.equal(e.y, 0);
});

test("a stunned enemy does not move", () => {
  const { w, e } = feedbackWorld("swarmer", 100, 100);
  e.stunT = 0.05; e.speedMult = 1;
  const x = e.x, y = e.y;
  update(w, DT, idle);
  assert.equal(e.x, x); assert.equal(e.y, y);
});

test("a stunned lunger's wind-up timer pauses", () => {
  const { w, e } = feedbackWorld("lunger", 180, 500);
  e.mode = "windup"; e.modeT = 0.5; e.stunT = 0.05;
  update(w, DT, idle);
  assert.equal(e.modeT, 0.5);
  for (let i = 0; i < 4; i++) update(w, DT, idle);
  assert.ok(e.modeT < 0.5);
});

test("bosses get half the stun and no knockback", () => {
  const { w, e } = feedbackWorld("boss", 100, 100);
  shootAt(w, e, 100, 105);
  update(w, DT, idle);
  assert.ok(Math.abs(e.stunT - 0.04) < 1e-9);
  assert.equal(e.x, 100); assert.equal(e.y, 100);
});

test("augment and reaction damage does not stun", () => {
  const { w, e } = feedbackWorld("swarmer", 100, 100);
  applyDamage(w, e, 5, { source: "augment" });
  applyDamage(w, e, 5, { source: "reaction", reactionId: "x" });
  assert.ok(!e.stunT);
  assert.equal(e.x, 100); assert.equal(e.y, 100);
});

test("kills and dashes push events", () => {
  const { w, e } = feedbackWorld("swarmer", 100, 100);
  applyDamage(w, e, 1e9, { source: "augment" });
  assert.deepEqual(w.events.kills.at(-1), { x: 100, y: 100, type: "swarmer", elite: false });
  w.events.dash.length = 0;
  update(w, DT, { mx: 0, my: -1, dash: true });
  assert.equal(w.events.dash.length, 1);
  const d = w.events.dash[0];
  assert.equal(d.dx, 0); assert.equal(d.dy, -1); assert.equal(d.x, 180);
});

test("kill and dash event lists are trimmed to 64", () => {
  const w = god(make());
  for (let i = 0; i < 100; i++) { w.events.kills.push({}); w.events.dash.push({}); }
  update(w, DT, idle);
  assert.equal(w.events.kills.length, 64); assert.equal(w.events.dash.length, 64);
});
