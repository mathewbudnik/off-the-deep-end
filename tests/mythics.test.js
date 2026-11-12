// Mythic abilities (docs/2026-11-07-mythic-abilities-design.md, round 2): Black Hole Burps as a tornado, Immortal Meat Pact as Fight For Your Life.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, refreshStats, update, pactLeft, HURT_IFRAMES } from "../src/world.js";
import { onKill, tickEffects, HOLE_CORE } from "../src/combat.js";
import { getAugment, buildStats } from "../src/augments.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };
const quiet = (owned = new Map()) => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, owned, rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = [];
  refreshStats(w); w.player.hp = w.player.maxHp;
  return w;
};
const BURPS = getAugment("black-hole-burps").hooks[0];
// A Burps hole opened by a kill at (x, y), with every chance roll passing.
const hole = (w, x, y) => {
  w.rng = () => 0;
  const dead = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x, y, hp: 0 });
  onKill(w, dead, "hit");
  w.enemies = w.enemies.filter((e) => e !== dead);
  return w.effects.find((fx) => fx.kind === "blackHole");
};

test("burps: a hole opens small and grows to its full radius over its life", () => {
  const w = quiet(new Map([["black-hole-burps", 1]]));
  const fx = hole(w, 100, 100);
  assert.equal(fx.radius, BURPS.r0);
  tickEffects(w, BURPS.dur / 2);
  assert.ok(fx.radius > BURPS.r0 && fx.radius < BURPS.radius, `half way: ${fx.radius}`);
  tickEffects(w, BURPS.dur / 2 - 0.01);
  assert.ok(Math.abs(fx.radius - BURPS.radius) < 1, `near the end: ${fx.radius}`);
});

test("burps: foes in the core are held and ground harder than foes at the rim; grunts can't walk out", () => {
  const w = quiet(new Map([["black-hole-burps", 1]]));
  const fx = hole(w, 200, 200);
  fx.radius = BURPS.radius; delete fx.grow;
  const core = Object.assign(spawnEnemy(w, "spitter", 1, 1), { x: 200 + BURPS.radius * HOLE_CORE * 0.5, y: 200, hp: 1e6, maxHp: 1e6 });
  const rim = Object.assign(spawnEnemy(w, "runner", 1, 1), { x: 200 + BURPS.radius * 0.9, y: 200, hp: 1e6, maxHp: 1e6 });
  tickEffects(w, 0.5);
  assert.ok(core.stunT > 0, "the core holds");
  assert.ok(1e6 - core.hp > 3 * (1e6 - rim.hp), `core ${1e6 - core.hp} vs rim ${1e6 - rim.hp}`);
  assert.ok(BURPS.pull > 115, "the pull beats the fastest grunt's walk (runner 115)");
});

test("burps: no black hole ever pulls or holds a boss", () => {
  const w = quiet(new Map([["black-hole-burps", 3]]));
  const fx = hole(w, 300, 300);
  fx.radius = BURPS.radius; delete fx.grow;
  const boss = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { type: "boss", x: 310, y: 300, hp: 1e6, maxHp: 1e6, stunT: 0 });
  tickEffects(w, 1);
  assert.deepEqual([boss.x, boss.y, boss.stunT], [310, 300, 0]);
});

test("pact: a killing blow starts Fight For Your Life at 1 heart, unhurt, with big damage, and hearts regrow", () => {
  const w = quiet(new Map([["immortal-meat-pact", 1]]));
  const base = w.stats.damage;
  w.player.hp = 1;
  Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x, y: w.player.y });
  update(w, DT, idle);
  assert.equal(w.player.hp, 1);
  assert.equal(w.state, "fight");
  assert.equal(pactLeft(w), 0);
  const fr = getAugment("immortal-meat-pact").frenzy;
  assert.ok(w.frenzyT > fr.dur - 0.1 && w.iframes > HURT_IFRAMES);
  update(w, DT, idle);
  assert.ok(w.stats.damage >= base * (1 + fr.mods.damagePct) - 1e-9, `${w.stats.damage} vs ${base}`);
  w.enemies = [];
  for (let i = 0; i < Math.round(fr.dur / DT) + 2; i++) update(w, DT, idle);
  assert.equal(w.frenzyT, 0);
  assert.ok(w.player.hp >= 1 + Math.floor(fr.dur / fr.regenEvery), `regrew to ${w.player.hp}`); // one heart per regenEvery s
  assert.equal(w.stats.damage, base, "the frenzy damage ends with it");
});

test("pact: saves run out (one per level), then a killing blow kills", () => {
  const w = quiet(new Map([["immortal-meat-pact", 2]]));
  const fr = getAugment("immortal-meat-pact").frenzy;
  for (let save = 0; save < 3; save++) {
    w.player.hp = 1; w.iframes = 0; w.frenzyT = 0;
    w.enemies = [Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x, y: w.player.y })];
    update(w, DT, idle);
    if (save < 2) assert.equal(w.state, "fight", `save ${save + 1}`);
    else assert.equal(w.state, "dead", "no saves left");
  }
  assert.equal(pactLeft(w), 0);
  assert.ok(fr.dur <= 5, "a short window, never permanent");
});

test("pact: the frenzy adds no stats outside Fight For Your Life", () => {
  const owned = new Map([["immortal-meat-pact", 3]]);
  assert.equal(buildStats(owned, 1, {}).damage, buildStats(new Map(), 1, {}).damage);
});
