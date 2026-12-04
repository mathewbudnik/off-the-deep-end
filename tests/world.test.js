import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, handleLayerBreaks, takePick, startTier, startEndless, update, spawnEnemy, spawnPoint, ARENA, VIEW, CLEAR_SECONDS, KILL_SECONDS } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { TIER_SECONDS, FINAL_TIER, ENDLESS_BOSS_EVERY } from "../src/waves.js";
import { applyDamage } from "../src/combat.js";
import { ENEMY_TYPES } from "../src/waves.js";
import { bossForDay, BOSS_LAYERS, tickBoss } from "../src/bosses.js";
import { skipCue } from "./skip-cue.js";

// Runs the boss-kill beat (a cue, no fight time) to its end.
const endKill = (w) => { while (w.state === "cue") update(w, 1 / 60, { mx: 0, my: 0, dash: false }); return w; };

const DT = 1 / 60;
function killBoss(w, boss) { for (let i = 0; i < 3; i++) { applyDamage(w, boss, 1e12, { source: "augment" }); tickBoss(boss.boss, 1); } }
const idle = { mx: 0, my: 0, dash: false };
const make = (owned = new Map([["rage-juice", 1], ["smoldering-spit", 1]])) => {
  const day = buildDay("2026-10-24");
  return skipCue(createWorld(day, owned, rngFor(day.seedKey, "run")));
};
// God build: world.bonusMaxHp is added to stats.maxHp every frame, so the player survives everything.
const god = (w) => { w.bonusMaxHp = 1e9; update(w, DT, idle); w.player.hp = w.player.maxHp; return w; };
// Steps the fight; the boss's entrance and a layer break's beat (cues, no fight time) are played through.
const skipEntrance = (w) => { while (w.cue?.kind === "entrance" || w.cue?.kind === "break") update(w, DT, idle); return w; };
const run = (w, seconds, input = idle) => { for (let i = 0; i < seconds / DT && skipEntrance(w).state === "fight"; i++) update(w, DT, input); skipEntrance(w); };

test("two identical worlds stay in lockstep for 600 frames", () => {
  const a = make(), b = make();
  for (let i = 0; i < 600; i++) { update(a, DT, idle); update(b, DT, idle); }
  assert.equal(a.enemies.length, b.enemies.length);
  assert.equal(a.player.hp, b.player.hp);
});

test("a surviving world reaches tierClear after TIER_SECONDS", () => {
  const w = god(make());
  run(w, TIER_SECONDS + 1);
  assert.equal(w.state, "cue");
  assert.equal(w.cue.kind, "clear");
  assert.ok(w.tierT >= TIER_SECONDS);
  update(w, CLEAR_SECONDS, idle);
  assert.equal(w.state, "tierClear");
});

test("kills award xp", () => {
  const w = god(make());
  run(w, 20);
  assert.ok(w.kills > 0);
  assert.ok(w.player.xp > 0);
  assert.ok(w.events.damage.length <= 300);
});

test("an unprotected player eventually dies", () => {
  const w = make(new Map());
  for (let tier = 1; tier < FINAL_TIER && w.state !== "dead"; tier++) {
    startTier(w, tier); skipCue(w);
    run(w, TIER_SECONDS + 1);
  }
  assert.equal(w.state, "dead");
  assert.ok(w.tier < FINAL_TIER);
});

test("startTier resets the tier clock, heals and clears enemies", () => {
  const w = god(make());
  run(w, 10);
  w.player.hp = 5;
  startTier(w, 2); skipCue(w);
  assert.equal(w.tier, 2);
  assert.equal(w.tierT, 0);
  assert.equal(w.state, "fight");
  assert.deepEqual(w.enemies.map((e) => e.type), ["spitter", "spitter"]); // only floor 2's opening pair (fight plan stage 1)
  assert.equal(w.player.hp, w.player.maxHp);
});

test("final tier needs the boss dead for finalClear", () => {
  const w = god(make());
  startTier(w, FINAL_TIER); skipCue(w);
  run(w, TIER_SECONDS + 5);
  assert.equal(w.state, "fight");
  const boss = w.enemies.find((e) => e.type === "boss");
  assert.ok(boss, "boss spawned");
  killBoss(w, boss);
  update(w, DT, idle);
  endKill(w);
  assert.equal(w.state, "finalClear");
  assert.equal(w.clearTime, w.runTime);
});

// Endless runs its own challenges now: step through their event cards and decline any bonus pick, as game.js would on a skip.
const runEndless = (w, seconds, input = idle) => {
  for (let i = 0; i < seconds / DT; i++) {
    if (w.state === "cue" && (w.cue.kind === "event" || w.cue.kind === "entrance")) skipCue(w);
    if (w.state === "pick") { w.pendingPick = null; w.state = "fight"; }
    if (w.state !== "fight") break;
    update(w, DT, input);
  }
};
const enterEndless = (w) => { startTier(w, FINAL_TIER); w.state = "finalClear"; startEndless(w); return w; };

test("endless tiers roll every 30 s without clearing enemies or healing", () => {
  const w = god(make());
  enterEndless(w);
  assert.equal(w.endless, true);
  assert.equal(w.tier, FINAL_TIER + 1);
  runEndless(w, 10);
  const marker = { id: 9999, type: "swarmer", x: 5, y: 5, hp: 1e12, maxHp: 1e12, radius: 9, xp: 0, status: {}, dmg: 0 };
  w.enemies.push(marker);
  w.player.hp = w.player.maxHp - 100;
  const hp = w.player.hp;
  runEndless(w, TIER_SECONDS - 10 + 0.1);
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
  runEndless(w, 5 * TIER_SECONDS + 0.5);
  assert.equal(w.tier, FINAL_TIER + ENDLESS_BOSS_EVERY);
  runEndless(w, TIER_SECONDS * 2);
  assert.equal(w.tier, FINAL_TIER + ENDLESS_BOSS_EVERY);
  const boss = w.enemies.find((e) => e.type === "boss");
  assert.ok(boss, "boss spawned");
  killBoss(w, boss);
  update(w, DT, idle);
  assert.equal(w.state, "bossClear");
  assert.equal(w.bossesBeaten, 1);
  assert.equal(w.enemies.length, 0);
});

// Boss-to-ending design §3 beat 4: the kill gets its moment before the choice. Cue time only, so the run's clock stops at the kill.
test("a boss kill holds the kill beat for KILL_SECONDS, then finalClear", () => {
  const w = god(make());
  startTier(w, FINAL_TIER); skipCue(w);
  run(w, TIER_SECONDS + 5);
  const boss = w.enemies.find((e) => e.type === "boss");
  w.enemies.push({ id: 999, type: "swarmer", x: 40, y: 40, hp: 5, maxHp: 5, radius: 9, xp: 0, status: {}, dmg: 0 });
  killBoss(w, boss);
  update(w, DT, idle);
  assert.equal(w.state, "cue");
  assert.equal(w.cue.kind, "kill");
  assert.equal(w.clearTime, w.runTime);
  assert.equal(w.enemies.length, 0);
  assert.ok(w.events.cleared.some((c) => c.type === "swarmer"), "the grunts pop in turn, as on a depth clear");
  assert.equal(w.bossFall.x, boss.x);
  assert.equal(w.bossFall.type, "boss");
  const t = w.runTime;
  for (let i = 0; i < Math.floor(KILL_SECONDS * 60) - 2; i++) update(w, 1 / 60, idle);
  assert.equal(w.state, "cue", "still in the beat");
  endKill(w);
  assert.equal(w.state, "finalClear");
  assert.equal(w.runTime, t, "no fight time passes during the beat");
});

test("a boss that died before the floor's clock ran out skips to the stamp, never dying twice", () => {
  const w = god(make());
  startTier(w, FINAL_TIER); skipCue(w);
  run(w, 3);
  killBoss(w, w.enemies.find((e) => e.type === "boss"));
  run(w, TIER_SECONDS);
  assert.equal(w.cue?.kind, "kill");
  assert.ok(w.cue.left <= KILL_SECONDS * 0.3 + 1e-9);
});

test("tier-8 boss sets bossesBeaten to 1", () => {
  const w = god(make());
  startTier(w, FINAL_TIER); skipCue(w);
  run(w, TIER_SECONDS + 5);
  killBoss(w, w.enemies.find((e) => e.type === "boss"));
  update(w, DT, idle);
  endKill(w);
  assert.equal(w.state, "finalClear");
  assert.equal(w.bossesBeaten, 1);
});

test("endless cap rises after 180 s", () => {
  const w = god(make());
  enterEndless(w);
  const base = w.plan.cap;
  runEndless(w, 100);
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
    w.enemies = [{ id: 999, type: "swarmer", x: w.player.x + 20, y: w.player.y, hp: 1e9, maxHp: 1e9, radius: 9, xp: 0, status: {}, dmg: 0 }];
    w.helpers.push({ x: w.player.x, y: w.player.y, life: 10, f, fireT: 10 });
    w.events.damage.length = 0;
    update(w, DT, idle);
    return w.events.damage.filter((e) => e.source === "augment").reduce((s, e) => s + e.amount, 0);
  };
  assert.ok(dmg(2.2) > dmg(1) && dmg(1) > 0);
});

test("final tier always ends: an unkillable boss cannot stall the run past the backstop", () => {
  const w = make(new Map());
  w.bonusMaxHp = 20; // 25 hearts: survives the normal final wave, not the escalation
  startTier(w, FINAL_TIER); skipCue(w);
  w.player.hp = 1e9;
  const limit = TIER_SECONDS + 90 + 180;
  for (let i = 0; i < (limit + 5) / 0.05 && skipEntrance(w).state === "fight"; i++) {
    for (const e of w.enemies) if (e.type === "boss") e.hp = e.maxHp = 1e12; // boss never dies
    update(w, 0.05, idle);
  }
  assert.equal(w.state, "dead");
  assert.ok(w.tierT <= limit, `final tier lasted ${w.tierT}s`);
});

test("finalClear removes the remaining enemies from the field", () => {
  const w = god(make());
  startTier(w, FINAL_TIER); skipCue(w);
  god(w);
  w.tierT = TIER_SECONDS;
  w.bossSpawned = true;
  w.enemies = [{ id: 5, type: "swarmer", x: 10, y: 10, hp: 1e9, maxHp: 1e9, radius: 9, xp: 0, status: {}, dmg: 0 }];
  update(w, DT, idle);
  endKill(w);
  assert.equal(w.state, "finalClear");
  assert.equal(w.enemies.length, 0);
});

test("enemy count never exceeds world.cap", () => {
  const w = god(make());
  for (let tier = 1; tier <= 3; tier++) {
    startTier(w, tier); skipCue(w);
    for (let i = 0; i < (TIER_SECONDS + 1) / DT && w.state === "fight"; i++) {
      update(w, DT, idle);
      assert.ok(w.enemies.length <= w.cap, `tier ${tier}: ${w.enemies.length} > ${w.cap}`);
    }
  }
});

test("a tier opens with burst enemies on its first frame", () => {
  const w = god(make());
  startTier(w, 2); skipCue(w);
  update(w, DT, idle);
  assert.ok(w.enemies.length >= 5, String(w.enemies.length));
});

test("spawn positions do not depend on combat rng use", () => {
  const day = buildDay("2026-10-24");
  const a = skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "run")));
  const b = skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "other")));
  update(a, DT, idle); update(b, DT, idle);
  const pos = (w) => w.enemies.slice(0, 5).map((e) => [e.x, e.y]);
  assert.equal(a.enemies.length >= 5, true);
  assert.deepEqual(pos(a), pos(b));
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
  startTier(w, 4); skipCue(w);
  w.cap = 1000;
  run(w, 10);
  assert.ok(w.enemies.some((e) => e.type === "lunger"));
  assert.ok(w.enemies.filter((e) => e.type !== "lunger").length >= 8, "grunts still spawn at their own rate");
});

test("a tier start sets world.tierStartT to world.t, also for an endless tier roll", () => {
  const w = make();
  assert.equal(w.tierStartT, w.t);
  run(w, 2);
  startTier(w, 2); skipCue(w);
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

test("aim: fires at the nearest enemy behind the swim direction", () => {
  const { w } = feedbackWorld("swarmer", 180, 700);
  w.fireT = 1 / w.stats.fireRate;
  update(w, DT, { mx: 0, my: -1, dash: false });
  assert.equal(w.shots.length, 1);
  assert.ok(w.shots[0].vy > 0);
  assert.ok(Math.abs(w.shots[0].vx) < 1e-6);
  assert.ok(Math.abs(Math.hypot(w.shots[0].vx, w.shots[0].vy) - 520) < 1e-9);
  assert.ok(w.facing[1] > 0.99);
});

test("aim: darts fly straight (no homing)", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 600);
  w.fireT = 1 / w.stats.fireRate;
  update(w, DT, idle);
  assert.equal(w.shots.length, 1);
  const { vx, vy } = w.shots[0];
  assert.ok(vx > 0);
  e.x -= 60; e.y += 60;
  w.fireT = -1e9;
  for (let i = 0; i < 3; i++) update(w, DT, idle);
  assert.equal(w.shots[0].vx, vx);
  assert.equal(w.shots[0].vy, vy);
});

test("aim: picks the nearer of two enemies regardless of heading", () => {
  const { w } = feedbackWorld("swarmer", 180, 400); // 200 ahead of an up-swimming diver
  const near = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(near, { x: 180 + 50, y: 600 + 50, hp: 1e6, maxHp: 1e6, speedMult: 0 }); // behind-right, nearer
  w.fireT = 1 / w.stats.fireRate;
  update(w, DT, idle); // default swim heading is up
  assert.equal(w.shots.length, 1);
  assert.ok(w.shots[0].vx > 0 && w.shots[0].vy > 0);
  assert.ok(Math.abs(w.shots[0].vx - w.shots[0].vy) < 1e-6);
});

test("aim: holds fire and keeps facing when nothing is alive", () => {
  const { w, e } = feedbackWorld("swarmer", 180, 700);
  w.fireT = 1 / w.stats.fireRate;
  update(w, DT, idle);
  const face = [...w.facing];
  e.dead = true; w.shots = [];
  w.fireT = 1 / w.stats.fireRate;
  update(w, DT, { mx: 1, my: 0, dash: false });
  assert.equal(w.shots.length, 0);
  assert.deepEqual(w.facing, face);
});

test("backpedaling is true only when swimming away from the aimed enemy", () => {
  const { w } = feedbackWorld("swarmer", 300, 600); // enemy to the right
  for (const [mx, my, back] of [[1, 0, false], [-1, 0, true], [0, -1, false], [0, 0, false]]) {
    update(w, 0, { mx, my, dash: false });
    assert.equal(w.player.backpedaling, back);
  }
});

test("dash motion and events follow the swim heading while darts aim at the enemy", () => {
  for (const [mx, stationary] of [[-1, false], [-1, true], [-0.25, false], [-0.25, true]]) {
    const { w } = feedbackWorld("swarmer", 300, 600);
    update(w, DT, { mx, my: 0, dash: false });
    if (stationary) for (let i = 0; i < 3; i++) update(w, DT, idle);
    assert.deepEqual(w.facing, [1, 0], "facing is the unit vector to the enemy");
    const x = w.player.x, y = w.player.y;
    update(w, DT, { mx: stationary ? 0 : mx, my: 0, dash: true });
    assert.ok(Math.abs(w.player.x - (x - w.stats.speed * 3.2 * DT)) < 1e-9);
    assert.equal(w.player.y, y);
    assert.deepEqual(w.events.dash.at(-1), { x, y, dx: -1, dy: 0 });
    assert.equal(w.player.backpedaling, !stationary);
    const duringDash = w.player.x;
    update(w, DT, idle);
    assert.ok(w.player.x < duringDash, "released dash continues along movement");
    assert.deepEqual(w.facing, [1, 0]);
  }
});

test("without targets facing keeps its last value", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 600);
  update(w, DT, { mx: -1, my: 0, dash: false });
  assert.deepEqual(w.facing, [1, 0]);
  e.dead = true;
  update(w, DT, { mx: 0, my: 0.25, dash: false });
  assert.deepEqual(w.facing, [1, 0]);
  update(w, DT, idle);
  assert.deepEqual(w.facing, [1, 0]);
});

test("shot metadata starts empty and advances only on actual player fire", () => {
  const w = make(new Map());
  assert.equal(w.shotN, 0);
  assert.equal(w.lastShotT, -Infinity);
  assert.equal(w.player.backpedaling, false);
  w.enemies = []; w.spawnAcc = 0; w.lungerAcc = 0; // clear the floor-1 opener
  w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0 };
  w.fireT = 1 / w.stats.fireRate;
  update(w, DT, idle);
  assert.equal(w.shotN, 0, "ready cooldown without a target");
  assert.equal(w.lastShotT, -Infinity);
  const e = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(e, { x: w.player.x, y: w.player.y - 100, hp: 1e6, maxHp: 1e6, speedMult: 0 });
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
  startTier(w, 2); skipCue(w);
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

test("an enemy on top of the diver takes a forward dart point-blank", () => {
  const { w, e } = feedbackWorld("swarmer", 180, 600);
  w.fireT = 1 / w.stats.fireRate;
  update(w, 0, idle);
  assert.equal(w.shotN, 1);
  assert.ok(e.hp < e.maxHp);
  assert.ok(w.facing.every(Number.isFinite));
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
  assert.equal(first.x, 110);
  assert.equal(w.shots.length, 0);
});

test("swept collision orders circle entry points rather than enemy centers", () => {
  const { w, e: target } = feedbackWorld("swarmer", 300, 100);
  const grazing = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(grazing, { x: 100, y: 112, speedMult: 0 });
  const first = spawnEnemy(w, "swarmer", 1, 1, 0, 0);
  Object.assign(first, { x: 105, y: 100, speedMult: 0 });
  shootAt(w, target, 0, 100);
  update(w, 0.3, idle);
  assert.deepEqual(w.events.damage.filter((ev) => ev.source === "hit").map((ev) => ev.targetId), [first.id]);
});

test("a dart misses enemies outside its straight swept path", () => {
  const { w, e } = feedbackWorld("swarmer", 100, 114); // 1 px outside hurtbox 10 + capsule half-width 3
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
  const diagonal = Math.hypot(ARENA.w, ARENA.h);
  w.shots.push({ x: 0, y: 0, vx: 520 * ARENA.w / diagonal, vy: 520 * ARENA.h / diagonal, target: e });
  update(w, diagonal / 520 - 0.01, idle);
  assert.equal(w.shots.length, 1);
  update(w, 0.02, idle);
  assert.equal(w.shots.length, 0);
});

test("an expiring dart cannot hit beyond its remaining lifetime", () => {
  const { w, e } = feedbackWorld("swarmer", 130, 100); // capsule tip after 0.01 s reaches 111.2, hurtbox+3 starts at 117
  w.fireT = -1e9;
  w.shots.push({ x: 100, y: 100, vx: 520, vy: 0, life: 0.01, target: e });
  update(w, 0.1, idle);
  assert.equal(w.shots.length, 0);
  assert.equal(w.events.damage.filter((ev) => ev.source === "hit").length, 0);
});

test("darts expire outside the arena margin before their lifetime ends", () => {
  const { w, e } = feedbackWorld("swarmer", 300, 300);
  w.fireT = -1e9;
  w.shots.push({ x: ARENA.w - 5, y: 100, vx: 520, vy: 0, target: e });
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

test("a shot hit stuns for 0.08 s and knocks back 10 units", () => {
  const { w, e } = feedbackWorld("swarmer", 100, 100);
  shootAt(w, e, 100, 105); // shot comes from below, so the push is up (-y)
  update(w, DT, idle);
  assert.ok(Math.abs(e.stunT - 0.08) < 1e-9);
  assert.ok(Math.abs(e.x - 100) < 1e-6 && Math.abs(e.y - 90) < 1e-6);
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
  assert.deepEqual(w.events.kills.at(-1), { x: 100, y: 100, type: "swarmer", elite: false, pts: 10 }); // pts: the score the kill earned (score.js)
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

test("floor 1 opens on frame 0 with 5 swarmers at the bulkheads and no random burst", () => {
  const w = make();
  assert.equal(w.enemies.length, 5);
  assert.ok(w.enemies.every((e) => e.type === "swarmer"));
  assert.ok(w.enemies.every((e) => Math.abs(e.x - w.player.x) > VIEW.w / 2 || Math.abs(e.y - w.player.y) > VIEW.h / 2), "all just outside the view");
  assert.equal(w.spawnAcc, 0);
  update(w, DT, idle);
  assert.equal(w.enemies.length, 5);
});

test("the opener rushes the player: the pack closes in within 3 s", () => {
  const w = god(make());
  const near = () => w.enemies.filter((e) => Math.hypot(e.x - w.player.x, e.y - w.player.y) < 60).length;
  assert.equal(near(), 0);
  w.plan.spawnRate = () => 0;
  run(w, 3);
  assert.ok(near() + w.kills >= 4, `${near()} near, ${w.kills} killed`);
});

test("pushboxes: enemies separate from each other and from the player, not while dashing", () => {
  const w = god(make());
  w.plan.spawnRate = () => 0; w.plan.lungerRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = [];
  w.stats.fireRate = 1e-9; w.fireT = 0;
  const a = spawnEnemy(w, "swarmer", 1e9, 0), b = spawnEnemy(w, "swarmer", 1e9, 0);
  a.x = b.x = 100; a.y = 100; b.y = 101;
  w.player.x = 300; w.player.y = 600;
  update(w, 1e-6, idle);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 18 - 1e-6);
  a.x = w.player.x; a.y = w.player.y - 1;
  update(w, 1e-6, idle);
  assert.ok(Math.hypot(a.x - w.player.x, a.y - w.player.y) >= 9 + 8 - 1e-6);
});

test("dart capsule: a shot grazing 3 px outside the hurtbox still hits", () => {
  const w = god(make());
  w.plan.spawnRate = () => 0; w.plan.lungerRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = [];
  const e = spawnEnemy(w, "swarmer", 1e9, 0);
  e.x = 200; e.y = 100 + 10 + 2.5; e.speedMult = 0; // hurtbox edge 2.5 px off the line of fire
  w.shots.push({ x: 100, y: 100, vx: 520, vy: 0, life: 2 });
  w.stats.fireRate = 1e-9; w.fireT = 0;
  const hp = e.hp;
  run(w, 0.3);
  assert.ok(e.hp < hp);
});

test("lunge hits a player inside the 26 px cone ahead of the lunger", () => {
  const w = god(make());
  w.plan.spawnRate = () => 0; w.plan.lungerRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = [];
  const e = spawnEnemy(w, "lunger", 1e9, 1);
  Object.assign(e, { mode: "lunge", modeT: 1, lx: 0, ly: 1, hitThisLunge: false, x: w.player.x, y: w.player.y - 34 });
  const hp = w.player.hp; w.iframes = 0;
  update(w, 1e-6, idle);
  assert.ok(e.hitThisLunge);
  assert.ok(w.player.hp < hp);
});

test("player starts at the arena centre", () => {
  const w = make();
  assert.deepEqual([ARENA.w, ARENA.h, w.player.x, w.player.y], [450, 800, 225, 400]);
});

const inView = (p, q) => Math.abs(q.x - p.x) <= VIEW.w / 2 && Math.abs(q.y - p.y) <= VIEW.h / 2;

test("spawnPoint lands outside the view rectangle around the player", () => {
  const w = make();
  for (const edge of [0, 1, 2, 3]) for (const along of [0, 0.5, 1]) {
    assert.ok(!inView(w.player, spawnPoint(w, edge, along, 12)), `edge ${edge} along ${along}`);
  }
});

test("spawnPoint stays within ARENA expanded by margin", () => {
  const w = make(), m = 20;
  w.player.x = 5; w.player.y = 5;
  for (const edge of [0, 1, 2, 3]) for (const along of [0, 0.5, 1]) {
    const q = spawnPoint(w, edge, along, m);
    assert.ok(q.x >= -m && q.x <= ARENA.w + m && q.y >= -m && q.y <= ARENA.h + m, `edge ${edge} along ${along}`);
  }
});

test("a player in a corner still gets spawns outside view when the arena allows", () => {
  const w = make();
  w.player.x = 5; w.player.y = 5;
  const cam = { x: VIEW.w / 2, y: VIEW.h / 2 }; // the camera clamps at the walls, so the nominal view sits in the corner
  for (const edge of [0, 1, 2, 3]) for (const along of [0, 0.5, 1]) {
    assert.ok(!inView(cam, spawnPoint(w, edge, along, 12)), `edge ${edge} along ${along}`);
  }
});

test("takePick validates the offer and level, raises owned, records picks and pickLog", () => {
  const w = make(new Map());
  assert.deepEqual(w.picks, []);
  assert.deepEqual(w.pickLog, []);
  assert.equal(takePick(w, "draft", ["rage-juice", "smoldering-spit"], "rage-juice"), true);
  assert.equal(w.owned.get("rage-juice"), 1);
  assert.equal(takePick(w, "reel", ["rage-juice"], "smoldering-spit"), false); // not offered (logged as a skip)
  assert.equal(w.owned.has("smoldering-spit"), false);
  w.owned.set("rage-juice", 3);
  assert.equal(takePick(w, "pod", ["rage-juice"], "rage-juice"), false); // already L3
  assert.equal(w.owned.get("rage-juice"), 3);
  assert.equal(takePick(w, "reel", ["rage-juice"], null), true); // skip
  assert.deepEqual(w.picks, ["rage-juice"]);
  assert.deepEqual(w.pickLog, [
    { source: "draft", offers: ["rage-juice", "smoldering-spit"], pick: "rage-juice" },
    { source: "reel", offers: ["rage-juice"], pick: null }, // rejected: not offered
    { source: "pod", offers: ["rage-juice"], pick: null }, // rejected: already L3
    { source: "reel", offers: ["rage-juice"], pick: null },
  ]);
});

test("takePick refreshes stats", () => {
  const w = make(new Map());
  const before = w.stats.damage;
  takePick(w, "draft", ["bullet-hose-gland"], "bullet-hose-gland"); // a standing stat (Rage Juice only acts after a hit since item pass I2b)
  assert.notDeepEqual(w.stats, make(new Map()).stats);
  assert.equal(before, make(new Map()).stats.damage);
});

// --- Task 11: the boss puzzle ---
import { bossLayerMultiplier, buildElements } from "../src/combat.js";
import { AUGMENT_ELEMENT_MAP } from "../src/elements.js";

const bossWorld = (owned) => {
  const w = god(make(owned ?? new Map()));
  startTier(w, FINAL_TIER); skipCue(w);
  run(w, TIER_SECONDS + 5);
  const boss = w.enemies.find((e) => e.type === "boss");
  assert.ok(boss, "boss spawned");
  w.enemies = [boss]; w.events.damage.length = 0; w.events.layerBreak.length = 0;
  return { w, boss };
};
const breakLayer = (w, boss) => { applyDamage(w, boss, 1e12, { source: "augment" }); tickBoss(boss.boss, 1); };

test("boss spawns with today's strain layers", () => {
  const { boss } = bossWorld();
  const strain = bossForDay("2026-10-24");
  assert.equal(boss.boss.strainId, strain);
  assert.equal(boss.boss.layer, BOSS_LAYERS[strain][0]);
  assert.equal(boss.hp, boss.boss.hp);
  assert.equal(boss.maxHp, boss.boss.maxHp);
});

test("the commitment curve: a counter layer's multiplier grows with the counter items owned (S6)", () => {
  const layer = BOSS_LAYERS[bossForDay("2026-10-24")][0];
  const strong = { plating: "radiation", barrier: "nanites", flesh: "plasma", swarm: "gravity" }[layer];
  const weak = strong === "plasma" ? "cryo" : "plasma";
  assert.deepEqual(bossLayerMultiplier(new Set([strong]), layer), { mult: 1.0, tone: "strong", element: strong, n: 1 });
  assert.equal(bossLayerMultiplier(new Set([weak]), layer).mult, 0.5);
  const items = Object.keys(AUGMENT_ELEMENT_MAP).filter((id) => AUGMENT_ELEMENT_MAP[id] === strong);
  const mults = [0, 1, 2, 3, 4].map((n) => bossLayerMultiplier(new Map(items.slice(0, n).map((id) => [id, 1])), layer).mult);
  assert.deepEqual(mults, [0.5, 1.0, 1.4, 1.8, 2.0]);
  assert.deepEqual([...buildElements(new Map([["smoldering-spit", 1], ["rage-juice", 1]]))], ["plasma"]);
});

test("kinetic-only build deals resist damage to every layer", () => {
  const { w, boss } = bossWorld();
  for (let i = 0; i < 3; i++) {
    const before = boss.boss.hp;
    w.t += 1; // the boss damage soak (combat.js BOSS_SOAK) refills, so the bot's own hits this frame don't soak this one
    applyDamage(w, boss, 10, { source: "hit" });
    assert.equal(before - boss.boss.hp, 5);
    assert.equal(w.events.damage.at(-1).tone, "resist");
    breakLayer(w, boss);
    if (i < 2) assert.ok(boss.boss.phaseIndex === i + 1);
  }
});

test("breaking layer 0 moves to layer 1, pushes layerBreak, speeds the boss, and brings no swarmers", () => {
  const { w, boss } = bossWorld();
  const first = boss.boss.layer, speed = boss.speedMult;
  applyDamage(w, boss, 1e12, { source: "augment" });
  assert.equal(boss.boss.phaseIndex, 1);
  assert.equal(boss.hp, boss.boss.hp);
  assert.equal(w.events.layerBreak.length, 1);
  assert.equal(w.events.layerBreak[0].layer, first);
  assert.equal(w.events.layerBreak[0].next, boss.boss.layer);
  handleLayerBreaks(w); handleLayerBreaks(w); // idempotent per event
  assert.equal(w.enemies.filter((e) => e.type === "swarmer").length, 0, "no layer-break burst (design 2026-11-01 §12.2)");
  assert.equal(boss.speedMult, speed * 1.25);
});

test("no damage during transition", () => {
  const { w, boss } = bossWorld();
  applyDamage(w, boss, 1e12, { source: "augment" });
  const hp = boss.boss.hp, events = w.events.damage.length;
  applyDamage(w, boss, 50, { source: "hit" });
  assert.equal(boss.boss.hp, hp);
  assert.equal(w.events.damage.length, events);
  tickBoss(boss.boss, 1);
  applyDamage(w, boss, 50, { source: "hit" });
  assert.ok(boss.boss.hp < hp);
});

test("final layer break kills the boss and clears the run", () => {
  const { w, boss } = bossWorld();
  breakLayer(w, boss); breakLayer(w, boss);
  assert.ok(!boss.dead);
  applyDamage(w, boss, 1e12, { source: "augment" });
  assert.ok(boss.dead);
  assert.equal(boss.hp, 0);
  update(w, DT, idle);
  endKill(w);
  assert.equal(w.state, "finalClear");
});

test("strong path: a two-item radiation build deals 1.4x to a plating layer with tone strong and the element", () => {
  const { w, boss } = bossWorld(new Map([["overcharged-spleen", 1], ["toxic-drool", 1]]));
  boss.boss.layer = "plating";
  const before = boss.boss.hp;
  applyDamage(w, boss, 10, { source: "hit" });
  assert.equal(before - boss.boss.hp, 14);
  const ev = w.events.damage.at(-1);
  assert.equal(ev.tone, "strong");
  assert.equal(ev.element, "radiation");
  assert.equal(ev.amount, 14);
});
