// Healer Drone (Mathew 2026-11-11; provisional, after Risk of Rain 2's Healing Drone and Isaac's support familiars): a drone circles the
// diver and every `every` s hands out the next boon in a fixed rotation (DRONE_BOONS): a shield that blocks one hit, a fire-rate boost,
// +1 heart, a damage boost. Fixed, never random, so every diver's day plays the same.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, refreshStats, update, DRONE_BOONS, GUNBOT_RANGE } from "../src/world.js";
import { onKill } from "../src/combat.js";
import { droneFlight, droneBoonLabel } from "../src/render/draw.js";
import { NumberPool } from "../src/render/numbers.js";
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
  let step0 = 0;
  for (let i = 0; i < Math.round(DRONE.every[0] * 5 / DT) + 2; i++) {
    step(w);
    if (w.droneStep !== step0) { step0 = w.droneStep; seen.push(DRONE_BOONS[(step0 - 1) % 4]); }
    for (const m of w.events.mythic) if (m.sheet.startsWith("fx/drone_") && !got.has(m)) got.add(m);
  }
  assert.deepEqual(seen, ["shield", "rally", "heart", "fury", "shield"]);
  assert.ok(![...got].some((m) => m.sheet === "fx/drone_shield"), "the shield shows as the gland's bubble, not its own ring fx");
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
    const dur = DRONE.boostDur[lvl - 1];
    run(w, dur);
    assert.equal(w.stats.fireRate, base.fireRate, "rally fades");
    run(w, gap * 2 - dur); // heart, then fury
    assert.ok(Math.abs(w.stats.damage / base.damage - (1 + pct)) < 1e-6, `fury at Lv${lvl}`);
  }
});

test("levels shorten the gap between boons", () => {
  assert.ok(DRONE.every[2] < DRONE.every[1] && DRONE.every[1] < DRONE.every[0]);
  assert.ok(DRONE.every[0] <= 6, "playtest 2026-11-12: it hands out boons more often than every 8 s");
  for (let i = 1; i < 3; i++) assert.ok(DRONE.boost[i] > DRONE.boost[i - 1] && DRONE.boostDur[i] > DRONE.boostDur[i - 1], "each level boosts harder and longer");
  assert.match(effectLine("healer-drone", 1, 2), /^Every 6→5s /);
  assert.doesNotMatch(effectLine("healer-drone", 3), /undefined|NaN/);
});

test("the drone dives to the diver for each boon, tethers, then swims back", () => {
  const w = quiet(), gap = DRONE.every[0];
  run(w, gap - 0.5);
  assert.equal(droneFlight(w).k, 0, "in its orbit before the boon");
  assert.ok(droneFlight(w).charge > 0 && droneFlight(w).boon === "shield", "charging up in the coming boon's colour");
  run(w, 0.45);
  const inbound = droneFlight(w);
  assert.ok(inbound.k > 0.5 && inbound.tether > 0 && inbound.boon === "shield", JSON.stringify(inbound));
  run(w, 0.07);
  const landed = droneFlight(w);
  assert.ok(landed.since != null && landed.since < 0.1 && landed.k > 0.8 && landed.tether > 0.5 && landed.boon === "shield", JSON.stringify(landed));
  run(w, 0.5);
  assert.equal(droneFlight(w).k, 0, "back in its orbit");
  assert.equal(w.droneLastBoon, "shield");
});

test("Gunbot Brood hatches a gunbot every N dart kills, up to its cap, and it shoots", () => {
  const card = getAugment("mini-me-maker");
  assert.equal(card.name, "Gunbot Brood");
  for (const lvl of [1, 2, 3]) {
    assert.doesNotMatch(card.name + card.line + effectLine("mini-me-maker", lvl), /helper/i, "no 'helper' in player-facing text");
    const L = card.hooks[0].levels[lvl - 1];
    const day = buildDay("2026-10-24");
    const w = skipCue(createWorld(day, new Map([["mini-me-maker", lvl]]), rngFor(day.seedKey, "run")));
    w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; refreshStats(w);
    const kill = () => onKill(w, Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + 30, y: w.player.y }), "hit");
    for (let i = 0; i < L.every - 1; i++) kill();
    assert.equal(w.helpers.length, 0, `Lv${lvl}: not yet`);
    kill();
    assert.equal(w.helpers.length, 1, `Lv${lvl}: one gunbot after ${L.every} kills`);
    for (let i = 0; i < L.every * (L.max + 2); i++) kill();
    assert.equal(w.helpers.length, L.max, `Lv${lvl}: capped at ${L.max}`);
  }
});

test("a gunbot fires at the diver's fire rate for its share of the damage", () => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map([["mini-me-maker", 1]]), rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.stats.fireRate = 3;
  const e = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + 80, y: w.player.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  w.helpers.push({ x: w.player.x, y: w.player.y, life: 8, dmg: 0.6 });
  const seen = new Set(), count = () => { for (const b of w.events.blasts) if (b.helper) seen.add(b); return seen.size; };
  for (let i = 0; i < 60; i++) { w.tierT = 0; update(w, DT, idle); w.stats.fireRate = 3; }
  const shots = count();
  assert.ok(shots >= 2 && shots <= 4, `~3 shots in 1 s at fire rate 3: ${shots}`);
  const far = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + GUNBOT_RANGE + 200, y: w.player.y, speedMult: 0 });
  e.dead = true;
  for (let i = 0; i < 60; i++) { w.tierT = 0; update(w, DT, idle); }
  assert.equal(count(), shots, "never fires at a foe out of range");
  far.dead = true;
});

test("Gunbot Brood's gunbots show each shot: a tracer from the gunbot to its target", () => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map([["mini-me-maker", 1]]), rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; refreshStats(w);
  const e = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + 60, y: w.player.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  const h = { x: w.player.x, y: w.player.y, life: 8, dmg: 0.6 };
  w.helpers.push(h);
  const tracers = new Set();
  for (let i = 0; i < 120; i++) {
    update(w, DT, idle);
    for (const b of w.events.blasts) if (b.kind === "arc" && b.helper && b.x2 === e.x && b.y2 === e.y) tracers.add(b);
  }
  assert.ok(tracers.size >= 2, `tracers: ${tracers.size}`);
  assert.ok(h.firedT > 0, "the helper remembers when it fired, for its muzzle flash");
});

test("each drone level changes what a boost does: L2+ raises both stats, L3 heals 2 hearts", () => {
  assert.deepEqual(DRONE.cross, [0, 0.25, 0.35]);
  assert.deepEqual(DRONE.heart, [1, 1, 2]);
  const w = quiet(2), base = { ...w.stats };
  run(w, DRONE.every[1] * 2 + 0.05); // shield, then rally
  assert.ok(Math.abs(w.stats.fireRate / base.fireRate - 1.5) < 1e-6 && Math.abs(w.stats.damage / base.damage - 1.25) < 1e-6, "L2 rally raises both");
  const w3 = quiet(3);
  run(w3, DRONE.every[2] * 2 + 0.05);
  w3.player.hp = w3.player.maxHp - 3;
  run(w3, DRONE.every[2]);
  assert.equal(w3.player.hp, w3.player.maxHp - 1, "L3 heart boon restores 2");
});

test("the drone names each boon above the diver with its real numbers", () => {
  assert.deepEqual(droneBoonLabel("rally", 1), ["+35% FIRE RATE", ""]);
  assert.deepEqual(droneBoonLabel("fury", 2), ["+50% DAMAGE", "+25% FIRE RATE"]);
  assert.deepEqual(droneBoonLabel("heart", 3), ["+2 HEARTS", ""]);
  assert.deepEqual(droneBoonLabel("shield", 1), ["SHIELD", ""]);
  assert.deepEqual(droneBoonLabel("regrow", 1), ["BUBBLE BACK", ""]);
});

test("one bubble: with Beefcake Gland the drone never gives its own shield; it regrows the gland's bubble, or skips ahead while it is up", () => {
  const day = buildDay("2026-10-24");
  const mk = () => { const w = skipCue(createWorld(day, new Map([["healer-drone", 1], ["beefcake-gland", 1]]), rngFor(day.seedKey, "run"))); w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; refreshStats(w); return w; };
  const down = mk();
  down.bubbleT = 99; // the bubble is regrowing
  run(down, DRONE.every[0] + 0.05);
  assert.equal(down.droneShield, false, "no second shield");
  assert.equal(down.bubbleT, 0, "the gland's bubble is back at once");
  assert.equal(down.droneLastBoon, "regrow");
  const up = mk();
  run(up, DRONE.every[0] + 0.05);
  assert.equal(up.droneShield, false);
  assert.equal(up.droneLastBoon, "rally", "the bubble was up: the drone handed over the next boon");
  run(up, DRONE.every[0]);
  assert.equal(up.droneLastBoon, "heart", "the rotation carries on from there");
});

test("a gunbot's hit is its own big mint number, never merged into the diver's darts", () => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map([["mini-me-maker", 1]]), rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; refreshStats(w);
  const e = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + 80, y: w.player.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  w.helpers.push({ x: w.player.x, y: w.player.y, life: 8, dmg: 0.6 });
  const hits = [], fx = new Set();
  for (let i = 0; i < 40; i++) { w.tierT = 0; update(w, DT, idle); hits.push(...w.events.damage.filter((d) => d.targetId === e.id)); for (const m of w.events.mythic) fx.add(m.sheet); }
  const ally = hits.filter((d) => d.ally);
  assert.ok(ally.length > 0 && ally.every((d) => Math.abs(d.amount - w.stats.damage * 0.6) < 1e-6), "gunbot hits are tagged ally");
  assert.ok(fx.has("fx/gunbot_hit"), "a hit flash on the foe");
  const tracer = w.events.blasts.find((b) => b.helper);
  assert.ok(!tracer || (tracer.straight && tracer.wide), "a thick straight tracer");
  const pool = new NumberPool();
  pool.spawn({ targetId: 1, amount: 10, element: "kinetic", x: 0, y: 0 });
  pool.spawn({ targetId: 1, amount: 6, element: "kinetic", x: 0, y: 0, ally: true });
  assert.equal(pool.items.length, 2, "the gunbot's number stands alone");
  assert.equal(pool.items[1].kind, "ally");
});
