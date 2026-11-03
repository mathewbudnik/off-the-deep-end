import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { mulberry } from "../src/rng.js";
import { createWorld, spawnEnemy, update } from "../src/world.js";
import { WEAPONS, WEAPON_IDS, weaponForDay, rangeMult, SHOTGUN_FALLOFF, RIFLE_FALLOFF } from "../src/shots.js";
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
  assert.ok(new Set(Array.from({ length: 30 }, (_, i) => weaponForDay(`2026-10-${String(i + 1).padStart(2, "0")}`))).size === 3, "all three appear in a month");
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

test("the rifle fires fast and procs on every second dart; the pistol fires slow, heavy bolts", () => {
  const r = world("rifle"), p = world("pistol");
  assert.ok(r.shotSpec.rateMult > 1 && p.shotSpec.rateMult < 1 && p.shotSpec.damageMult > 2);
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
