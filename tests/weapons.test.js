import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { mulberry } from "../src/rng.js";
import { createWorld, spawnEnemy, update } from "../src/world.js";
import { WEAPONS, WEAPON_IDS, PISTOL_BURST, burstRate, weaponForDay, rangeMult, boltWindow, composeShotSpec, SHOTGUN_FALLOFF, RIFLE_FALLOFF } from "../src/shots.js";
import { ENEMY_TYPES } from "../src/waves.js";
import { buildStats } from "../src/augments.js";
import { onKill, BLACK_HOLE_CAP } from "../src/combat.js";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { skipCue } from "./skip-cue.js";

const world = (weapon) => {
  const w = skipCue(createWorld({ ...buildDay("2026-10-27"), weapon }, new Map(), mulberry(1)));
  w.enemies = []; w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0 }; w.spawnAcc = 0;
  const e = spawnEnemy(w, "swarmer", 1, 1); e.x = w.player.x; e.y = w.player.y - 150; e.hp = e.maxHp = 1e9;
  return w;
};

test("the Gun of the Day is seeded per day, the same for everyone, and is a real weapon", () => {
  for (let d = 1; d <= 30; d++) {
    const key = `2026-10-${String(d).padStart(2, "0")}`;
    assert.ok(WEAPON_IDS.includes(weaponForDay(key)));
    assert.equal(createGame(key, createStorage()).day.weapon, weaponForDay(key));
  }
  assert.ok(new Set(Array.from({ length: 30 }, (_, i) => weaponForDay(`2026-10-${String(i + 1).padStart(2, "0")}`))).size === 4, "all four appear in a month");
});

test("a bare world (no day weapon) keeps the old dart", () => {
  const w = world(undefined);
  assert.equal(w.weapon, "dart");
  assert.equal(w.shotSpec.weaponId, WEAPONS.dart.weaponId);
});

test("the shotgun fires a fan of 6 pellets per trigger; only the first pellet procs", () => {
  const w = world("shotgun"); w.shots = []; w.fireT = 0;
  const before = w.shotN;
  w.fireT = 1 / (w.stats.fireRate * w.shotSpec.rateMult); update(w, 0.0001, { mx: 0, my: 0, dash: false });
  const fresh = w.shots.filter((s) => s.n === before);
  assert.equal(fresh.length, 6);
  assert.equal(w.shotN, before + 1, "one trigger, one dart index");
  assert.equal(fresh.filter((s) => s.spec.proc.coefficient > 0).length, 1);
  const angles = fresh.map((s) => Math.atan2(s.vy, s.vx)).sort((a, b) => a - b);
  assert.ok(Math.abs(angles.at(-1) - angles[0] - WEAPONS.shotgun.spread) < 1e-9);
});

test("the rifle fires fast and procs on every second dart", () => {
  const r = world("rifle");
  assert.ok(r.shotSpec.rateMult > 1);
  const procs = [];
  for (let i = 0; i < 4; i++) { r.shots = []; r.fireT = 1 / (r.stats.fireRate * r.shotSpec.rateMult); update(r, 0.0001, { mx: 0, my: 0, dash: false }); procs.push(r.shots.at(-1)?.spec.proc.coefficient > 0); }
  assert.deepEqual(procs.filter(Boolean).length, 2);
});

test("black holes are capped on screen, however many kills open them", () => {
  const w = world("pistol");
  w.owned.set("black-hole-burps", 3); w.rng = () => 0; // every roll passes
  for (let i = 0; i < 10; i++) { const e = spawnEnemy(w, "swarmer", 1, 1); e.hp = 0; onKill(w, e); }
  assert.equal(w.effects.filter((fx) => fx.kind === "blackHole").length, BLACK_HOLE_CAP);
});

test("range identity: the shotgun hits harder close, the rifle harder far, the pistol is flat", () => {
  assert.equal(rangeMult(WEAPONS.shotgun, 0), SHOTGUN_FALLOFF.at[0]);
  assert.equal(rangeMult(WEAPONS.shotgun, 1000), SHOTGUN_FALLOFF.at[1]);
  assert.ok(SHOTGUN_FALLOFF.at[0] > 1 && SHOTGUN_FALLOFF.at[1] < 1);
  assert.ok(RIFLE_FALLOFF.at[0] < 1 && RIFLE_FALLOFF.at[1] > 1);
  assert.equal(rangeMult(WEAPONS.rifle, (RIFLE_FALLOFF.near + RIFLE_FALLOFF.far) / 2), (RIFLE_FALLOFF.at[0] + RIFLE_FALLOFF.at[1]) / 2, "linear between near and far");
  assert.equal(rangeMult(WEAPONS.pistol, 50), 1); assert.equal(rangeMult(WEAPONS.pistol, 500), 1);
});

test("a point-blank shotgun pellet deals more than one from range (the hit uses the shot's flight distance)", () => {
  const dmgAt = (gap) => {
    const w = world("shotgun"); w.enemies[0].y = w.player.y - gap; w.enemies[0].speedMult = 0; // it stays at the gap
    w.fireT = 1 / (w.stats.fireRate * w.shotSpec.rateMult);
    for (let i = 0; i < 200; i++) { update(w, 1 / 20, { mx: 0, my: 0, dash: false }); const d = w.events.damage.find((e) => e.gun && !e.crit); if (d) return d.amount; w.events.damage.length = 0; }
  };
  assert.ok(dmgAt(30) > dmgAt(220) * 1.4, `${dmgAt(30)} vs ${dmgAt(220)}`);
});

test("every gun pellet and stream shot is tagged as the gun's damage, procs or not (playtest report: gun share)", () => {
  for (const weapon of ["shotgun", "rifle"]) {
    const w = world(weapon);
    const hits = [];
    for (let i = 0; i < 200 && hits.length < 12; i++) { update(w, 1 / 20, { mx: 0, my: 0, dash: false }); hits.push(...w.events.damage); w.events.damage.length = 0; }
    assert.ok(hits.length >= 6, `${weapon} landed hits`);
    assert.ok(hits.every((d) => d.gun), `${weapon}: all gun-tagged`);
    assert.ok(hits.some((d) => d.source === "augment"), `${weapon}: non-proc shots keep source augment (on-kill rules unchanged)`);
  }
});

// Bolt sniper (provisional): one heavy, piercing round per slow bolt cycle.
const fire = (w) => { w.fireT = 1 / (w.stats.fireRate * w.shotSpec.rateMult); update(w, 0.0001, { mx: 0, my: 0, dash: false }); };
test("the sniper fires the slowest single round of any gun, and it pierces one foe on its own", () => {
  const s = WEAPONS.sniper;
  for (const id of ["pistol", "rifle", "shotgun"]) assert.ok(s.rateMult < WEAPONS[id].rateMult, `slower than the ${id}`);
  assert.equal(s.count, 1); assert.equal(s.pierce, 1); assert.ok(!s.falloff, "flat with range");
  const w = world("sniper"); w.shots = []; const before = w.shotN;
  fire(w);
  assert.equal(w.shots.length, 1); assert.equal(w.shotN, before + 1);
  assert.ok(w.shots[0].spec.proc.coefficient > 0, "every round procs");
});

test("a sniper round one-shots every floor-1 regular foe except the puffer at base stats", () => {
  const dmg = buildStats(new Map()).damage * WEAPONS.sniper.damageMult;
  for (const type of ["swarmer", "runner", "lunger", "spitter", "eel"]) assert.ok(dmg >= ENEMY_TYPES[type].hp, `${type}: ${ENEMY_TYPES[type].hp} hp vs ${dmg}`);
  assert.ok(dmg < ENEMY_TYPES.puffer.hp, "the puffer takes two");
});

test("a sniper round kills a floor-1 swarmer in one hit and goes on into the foe behind it", () => {
  const w = world("sniper"), front = w.enemies[0];
  front.hp = front.maxHp = ENEMY_TYPES.swarmer.hp; front.speedMult = 0;
  const back = spawnEnemy(w, "swarmer", 1, 1); back.x = w.player.x; back.y = w.player.y - 220; back.hp = back.maxHp = 1e9; back.speedMult = 0;
  w.rng = () => 0.99; // no crit
  fire(w);
  const hits = [];
  for (let i = 0; i < 20 && hits.length < 2; i++) { update(w, 1 / 20, { mx: 0, my: 0, dash: false }); hits.push(...w.events.damage.filter((d) => d.gun || d.targetId === back.id)); w.events.damage.length = 0; }
  assert.ok(!(front.hp > 0), "the front swarmer died to one round");
  assert.ok(hits.some((d) => d.targetId === back.id), "the round pierced into the one behind");
});

test("the sniper's pierce adds to pierce items, under the cap", () => {
  assert.equal(composeShotSpec(new Map(), WEAPONS.sniper).pierce, 1);
  assert.equal(composeShotSpec(new Map([["skewer-storm", 1]]), WEAPONS.sniper).pierce, 4, "plus Skewer Storm's three (retired, still replays)");
  assert.equal(composeShotSpec(new Map(), WEAPONS.pistol).pierce, 0, "other guns unchanged");
});

test("fire-rate and damage items scale the sniper like any gun", () => {
  const base = world("sniper"), fast = world("sniper"), hard = world("sniper");
  fast.owned.set("bullet-hose-gland", 1); hard.owned.set("overcharged-spleen", 1);
  update(fast, 0.0001, { mx: 0, my: 0, dash: false }); update(hard, 0.0001, { mx: 0, my: 0, dash: false });
  assert.ok(fast.stats.fireRate * fast.shotSpec.rateMult > base.stats.fireRate * base.shotSpec.rateMult);
  assert.ok(hard.stats.damage * hard.shotSpec.damageMult > base.stats.damage * base.shotSpec.damageMult);
});

test("the bolt cycle sits inside the fire interval, squeezed when fire-rate items shorten it; other guns have none", () => {
  const slow = boltWindow(WEAPONS.sniper, 1 / (3 * WEAPONS.sniper.rateMult));
  assert.deepEqual(slow, WEAPONS.sniper.gun.bolt, "unsqueezed at base fire rate");
  const quick = boltWindow(WEAPONS.sniper, 0.4);
  assert.ok(quick.at + quick.dur <= 0.9 * 0.4 + 1e-9);
  for (const id of ["dart", "pistol", "rifle", "shotgun"]) assert.equal(boltWindow(WEAPONS[id], 0.5), null);
});

// Burst pistol (Mathew 2026-11-12): 17 rounds very fast, a reload of about 2 s, then the next burst; the same damage per second as before.
const pistolShotTimes = (owned = [], seconds = 6, out = {}) => {
  const w = world("pistol"), times = [];
  for (const [id, lvl] of owned) w.owned.set(id, lvl);
  out.world = w;
  for (let i = 0; i < Math.round(seconds * 600); i++) {
    const before = w.shotN;
    update(w, 1 / 600, { mx: 0, my: 0, dash: false });
    if (w.shotN > before) times.push(w.t);
    w.shots = [];
  }
  return times;
};
const bursts = (times) => times.reduce((out, t, i) => { if (!i || t - times[i - 1] > 0.5) out.push([]); out.at(-1).push(t); return out; }, []);

test("the pistol fires 17-round bursts at 20 rounds a second, with a 2 s reload between them", () => {
  const bs = bursts(pistolShotTimes());
  assert.ok(bs.length >= 2, `bursts: ${bs.length}`);
  for (const b of bs.slice(0, -1)) assert.equal(b.length, 17);
  const inBurst = (bs[0].at(-1) - bs[0][0]) / 16;
  assert.ok(Math.abs(inBurst - 1 / 20) < 0.003, `gap ${inBurst}`);
  const reload = bs[1][0] - bs[0].at(-1);
  assert.ok(Math.abs(reload - (2 + 1 / 20)) < 0.01, `reload ${reload}`);
});

test("fire-rate items speed up the pistol's bursts and its reload alike", () => {
  const out = {}, bs = bursts(pistolShotTimes([["cheetah-glands", 3], ["overcharged-spleen", 3]], 6, out));
  const k = out.world.stats.fireRate / 3;
  assert.ok(k > 1.05, `fire rate x${k}`);
  assert.equal(bs[0].length, 17);
  const reload = bs[1][0] - bs[0].at(-1);
  assert.ok(Math.abs(reload - (2 + 1 / 20) / k) < 0.01, `reload ${reload} at x${k}`);
});

test("the burst pistol keeps the old pistol's damage per second, and its rounds are small, fast and real", () => {
  const p = WEAPONS.pistol;
  assert.ok(Math.abs(p.damageMult * p.rateMult - 2.4 * 1.6 / 3) < 1e-9);
  assert.equal(p.rateMult, burstRate(PISTOL_BURST));
  assert.deepEqual([PISTOL_BURST.n, PISTOL_BURST.rate * 3, PISTOL_BURST.reload / (PISTOL_BURST.rate * 3)], [17, 20, 2]);
  assert.ok(p.speed > WEAPONS.rifle.speed && p.width <= WEAPONS.rifle.width, "faster and no fatter than a rifle round");
  const w = world("pistol");
  for (let i = 0; i < 120; i++) update(w, 1 / 600, { mx: 0, my: 0, dash: false });
  assert.ok(w.shots.length >= 3, "each round is its own projectile in flight");
  assert.equal(new Set(w.shots.map((s) => s.n)).size, w.shots.length);
});

test("other guns have no burst", () => {
  for (const id of ["dart", "rifle", "shotgun", "sniper"]) assert.equal(WEAPONS[id].burst, undefined);
});
