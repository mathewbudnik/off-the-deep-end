// Defence and helper items (docs/2026-11-07-defense-utility-items-design.md rounds 1-2, ported 2026-11-19): the tank line and Drone Dock.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, refreshStats, update, dodgeChance, hurtR, colossusHolds, enragedBossUp, DODGE_CAP, HURT_IFRAMES, BOSS_ENRAGE_MAX } from "../src/world.js";
import { onDashThrough } from "../src/combat.js";
import { buildStats, factorFor, getAugment } from "../src/augments.js";
import { ENDLESS_HARD_AFTER } from "../src/waves.js";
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
const touch = (w, over = {}) => Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x, y: w.player.y, hp: 1e6, maxHp: 1e6, speedMult: 0, ...over });
const shotAt = (w, x, y) => w.enemyShots.push({ x, y, vx: 0, vy: 0, dmg: 1, life: 4 });

test("callus patch: a base chance by level, more after each landed hit, never past the cap", () => {
  const w = quiet([["callus-patch", 3]]);
  const base = dodgeChance(w);
  assert.ok(Math.abs(base - 0.1 * factorFor(getAugment("callus-patch"), 3)) < 1e-9);
  w.rng = () => 0.99; // the roll fails: the hit lands
  touch(w); update(w, DT, idle);
  assert.equal(w.player.hp, w.player.maxHp - 1);
  assert.ok(dodgeChance(w) > base, "a landed hit hardens you");
  w.callus = Array(20).fill(w.t + 5);
  assert.equal(dodgeChance(w), DODGE_CAP);
});

test("a shrugged hit costs nothing and gives a hit's i-frames; slick mucus adds a speed burst", () => {
  const w = quiet([["slick-mucus", 1]]);
  w.rng = () => 0; // the roll succeeds
  touch(w); update(w, DT, idle);
  assert.equal(w.player.hp, w.player.maxHp);
  assert.ok(w.iframes > HURT_IFRAMES - 0.1);
  assert.ok(w.slickT > 0);
  assert.ok(w.events.mythic.some((m) => m.sheet === "fx/shrug"));
  w.enemies = [];
  const x0 = w.player.x; update(w, DT, { mx: 1, my: 0, dash: false });
  assert.ok(w.player.x - x0 > w.stats.speed * DT * 1.4, "faster during the burst");
});

test("thick hide: +1 heart, +1 more every 2 floors survived, up to 3 more", () => {
  const hp = (tiers) => buildStats(new Map([["thick-hide", 1]]), 1, { tiersSurvived: tiers }).maxHp;
  assert.deepEqual([0, 1, 2, 4, 6, 10].map(hp), [6, 6, 7, 8, 9, 9]);
});

test("heavy heart: damage grows with max hearts", () => {
  const dmg = (owned) => buildStats(new Map(owned), 1, {}).damage;
  assert.ok(Math.abs(dmg([["heavy-heart", 1]]) / dmg([]) - 1.4) < 1e-9, "5 hearts: +40% (tuning pass 2026-11-19; was +25%)");
  assert.ok(dmg([["heavy-heart", 1], ["thick-hide", 3]]) > dmg([["heavy-heart", 1]]));
});

test("retaliation gland: a hit that costs a heart blasts and shoves grunts", () => {
  const w = quiet([["retaliation-gland", 1]]);
  w.rng = () => 0.99;
  const near = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + 30, y: w.player.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  touch(w); update(w, DT, idle);
  assert.equal(w.player.hp, w.player.maxHp - 1);
  assert.ok(near.hp < 1e6 && near.x > w.player.x + 30 + 20, `shoved to ${near.x - w.player.x}`);
  assert.ok(w.events.mythic.some((m) => m.sheet === "fx/retaliate"));
});

test("body slam: the ram scales with max hearts", () => {
  const ram = (owned) => { const w = quiet(owned); const e = touch(w); onDashThrough(w, e); return 1e6 - e.hp; };
  const five = ram([["body-slam", 1]]), more = ram([["body-slam", 1], ["thick-hide", 3]]);
  assert.ok(Math.abs(five - quiet([["body-slam", 1]]).stats.damage * 0.5 * 5) < 1e-6);
  assert.ok(more > five);
});

test("drone dock: level drones circle and shoot; one eats an enemy shot and goes down", () => {
  const w = quiet([["drone-dock", 2]]);
  update(w, DT, idle);
  assert.equal(w.drones.length, 2);
  const d = w.drones[0];
  shotAt(w, d.x, d.y);
  update(w, DT, idle);
  assert.equal(w.enemyShots.length, 0);
  assert.equal(w.player.hp, w.player.maxHp);
  assert.ok(w.drones[0].downT > 2.5);
  Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + 150, y: w.player.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  for (let i = 0; i < 120; i++) update(w, DT, idle);
  assert.ok(w.events.damage.some((e) => e.source === "augment"), "the drones shoot");
});

test("colossus gland: bigger, no hit costs more than 1 heart, and touching grunts get hurt", () => {
  const w = quiet([["colossus-gland", 1]]);
  assert.ok(hurtR(w) > hurtR(quiet([])));
  w.rng = () => 0.99;
  const e = touch(w, { elite: true }); // an elite's touch costs 2
  for (let i = 0; i < 30; i++) update(w, DT, idle);
  assert.equal(w.player.hp, w.player.maxHp - 1);
  assert.ok(e.hp < 1e6, "the touch hurts it");
});

test("colossus gland: its cap and shove lapse once endless turns hard; the touch damage stays", () => {
  const w = quiet([["colossus-gland", 1]]);
  assert.equal(colossusHolds(w), true, "the daily run");
  w.endless = true; w.endlessT = ENDLESS_HARD_AFTER - 1;
  assert.equal(colossusHolds(w), true, "early endless");
  w.endlessT = ENDLESS_HARD_AFTER + 1;
  assert.equal(colossusHolds(w), false, "hard endless");
  w.rng = () => 0.99;
  const e = touch(w, { elite: true });
  for (let i = 0; i < 30; i++) update(w, DT, idle);
  assert.equal(w.player.hp, w.player.maxHp - 2, "the elite's 2 hearts land in full");
  assert.ok(e.hp < 1e6, "the touch still hurts it");
});

test("a fully enraged boss breaks the dodge and Colossus Gland's cap", () => {
  const w = quiet([["callus-patch", 3], ["colossus-gland", 1]]);
  const boss = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { type: "boss", x: w.player.x + 300, y: w.player.y, enrage: BOSS_ENRAGE_MAX, hp: 1e9, maxHp: 1e9, speedMult: 0 });
  assert.equal(enragedBossUp(w), true);
  w.rng = () => 0; // a roll that would always dodge
  touch(w, { elite: true }); update(w, DT, idle);
  assert.equal(w.player.hp, w.player.maxHp - 2, "no dodge, and the elite's 2 hearts land in full");
  boss.enrage = 1;
  assert.equal(enragedBossUp(w), false);
});

test("the 11 ported cards each have a two-letter placeholder code, unique and never an emoji", async () => {
  const { iconCode } = await import("../src/augments.js");
  const ids = ["callus-patch", "thick-hide", "slick-mucus", "heavy-heart", "retaliation-gland", "plant-and-charge", "sentry-spawn", "possession-spores", "drone-dock", "body-slam", "colossus-gland"];
  const codes = ids.map(iconCode);
  for (const c of codes) assert.match(c, /^[A-Z]{2}$/);
  assert.equal(new Set(codes).size, ids.length);
  assert.match(iconCode("rage-juice"), /^[A-Z]{2}$/, "an emoji icon falls back to letters of the name");
});
