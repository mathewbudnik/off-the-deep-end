// Needle Nose's flicker lance and Deadeye Stance's beam (docs/2026-11-10-beam-items-design.md), and bounce-or-lasers (offers.js EXCLUSIVE).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { createWorld, update } from "../src/world.js";
import { rngFor } from "../src/rng.js";
import { foesOnLine, gunDps, BEAM_TICK, BEAM_TURN } from "../src/combat.js";
import { offerable, reelOffers, podOffers, rewardOffers } from "../src/offers.js";
import { getAugment } from "../src/augments.js";
import { skipCue } from "./skip-cue.js";

const idle = { dx: 0, dy: 0, dash: false };
const enemy = (id, x, y) => ({ id, type: "swarmer", x, y, hp: 1e6, maxHp: 1e6, radius: 8, xp: 0, status: {}, dmg: 0, speedMult: 0 });
function world(build, enemies) {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map(build), rngFor(day.seedKey, "run")));
  w.enemies = enemies;
  w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0 };
  w.spawnAcc = 0; w.lungerAcc = 0;
  w.player.x = 100; w.player.y = 400;
  w.bonusMaxHp = 1e6; w.player.hp = w.player.maxHp + w.bonusMaxHp;
  return w;
}
const hitsOn = (w, id) => w.events.damage.filter((e) => e.targetId === id && e.amount > 0 && !e.mark); // not the nanite arc (S6)

test("foesOnLine: a foe counts when its body touches the segment, not behind the start or past the reach", () => {
  const w = { enemies: [enemy(1, 50, 0), enemy(2, 50, 9), enemy(3, 50, 20), enemy(4, -20, 0), enemy(5, 165, 0), enemy(6, 175, 0)] };
  assert.deepEqual(foesOnLine(w, 0, 0, 1, 0, 160, 4).map((e) => e.id), [1, 2, 5]);
});

test("Needle Nose: each shot's laser hits every foe on the line within reach for 125%, and sears the dart's target too, with no procs", () => {
  for (const [lvl, reach, sear, lance] of [[1, 200, 0.5, 1.25], [2, 260, 0.9, 1.9], [3, 340, 1.25, 2.6]]) {
    const w = world([["needle-nose", lvl]], [enemy(1, 150, 400), enemy(2, 100 + reach - 10, 400), enemy(3, 100 + reach + 30, 400)]);
    w.fireT = 10;
    update(w, 1 / 60, idle);
    assert.equal(w.aimId, 1);
    const shot = w.stats.damage * w.shotSpec.damageMult;
    const seared = hitsOn(w, 1).filter((d) => d.source === "augment");
    assert.equal(seared.length, 1, `L${lvl}: the lance sears the dart's target once`);
    assert.ok(Math.abs(seared[0].amount - shot * sear) < 1e-6, `L${lvl}: +${sear * 100}% on the target`);
    assert.equal(hitsOn(w, 2).length, 1, `L${lvl}: the foe inside ${reach} is lanced`);
    assert.equal(hitsOn(w, 2)[0].source, "augment");
    assert.equal(hitsOn(w, 3).length, 0, "past the reach");
    assert.ok(Math.abs(hitsOn(w, 2)[0].amount - shot * lance) < 1e-6, `${lance * 100}% of the shot's damage`);
  }
});

test("owning Needle Nose leans Deadeye Stance into offers (and the reverse): the laser family", async () => {
  const { linkedIds } = await import("../src/offers.js");
  assert.ok(linkedIds(new Map([["needle-nose", 1]])).has("deadeye-stance"));
  assert.ok(linkedIds(new Map([["deadeye-stance", 1]])).has("needle-nose"));
  assert.ok(!linkedIds(new Map([["boing-bullets", 1]])).has("deadeye-stance"));
});

test("Needle Nose no longer pierces; the lance flickers once per trigger", () => {
  const w = world([["needle-nose", 3]], [enemy(1, 150, 400)]);
  assert.equal(w.shotSpec.pierce, 0);
  w.fireT = 10;
  update(w, 1 / 60, idle);
  assert.equal(w.events.mythic.filter((m) => m.sheet === "fx/needle_lance").length, 1);
});

test("Needle Nose converts each gun: the sniper's long heavy beam, the shotgun's fan of lasers, the rifle's thin stream", () => {
  const fire = (weapon, foes) => {
    const day = { ...buildDay("2026-10-24"), weapon };
    const w = skipCue(createWorld(day, new Map([["needle-nose", 1]]), rngFor(day.seedKey, "run")));
    w.enemies = foes; w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0 }; w.spawnAcc = 0; w.lungerAcc = 0;
    w.player.x = 100; w.player.y = 400; w.fireT = 10;
    update(w, 1 / 60, idle);
    return { w, rays: w.events.mythic.filter((m) => m.sheet === "fx/needle_lance") };
  };
  const sniper = fire("sniper", [enemy(1, 150, 400), enemy(2, 360, 400)]);
  assert.equal(sniper.rays.length, 1);
  assert.deepEqual([sniper.rays[0].form, sniper.rays[0].r, sniper.rays[0].w], ["beam", 280, 9]);
  const shot = sniper.w.stats.damage * sniper.w.shotSpec.damageMult;
  assert.ok(hitsOn(sniper.w, 2).some((d) => d.source === "augment" && Math.abs(d.amount - shot * 1.25 * 1.6) < 1e-6), "past the item's own reach, x1.6");
  const shotgun = fire("shotgun", [enemy(1, 150, 400)]);
  assert.equal(shotgun.rays.length, 6, "one laser per pellet");
  const fan = shotgun.rays.map((r) => r.angle);
  assert.ok(Math.abs(fan[5] - fan[0] - shotgun.w.shotSpec.spread) < 1e-9, "across the gun's own spread");
  assert.deepEqual([...new Set(shotgun.rays.map((r) => r.ray))], [0, 1, 2, 3, 4, 5]);
  const rifle = fire("rifle", [enemy(1, 150, 400)]);
  assert.deepEqual([rifle.rays.length, rifle.rays[0].form, rifle.rays[0].w], [1, "stream", 4.5]);
});

test("Deadeye beam: off while moving, on after holding still, ticks every foe on it for beam x gun dps", () => {
  const h = getAugment("deadeye-stance").hooks[0];
  const w = world([["deadeye-stance", 1]], [enemy(1, 150, 400), enemy(2, 300, 400), enemy(3, 100 + h.reach + 40, 400)]);
  update(w, 1 / 60, { dx: 1, dy: 0, dash: false });
  assert.equal(w.beam, null, "moving: no beam");
  w.player.x = 100; w.player.y = 400;
  for (let t = 0; t < h.still + 0.05; t += 1 / 60) update(w, 1 / 60, idle);
  assert.ok(w.beam, "held still: the beam is on");
  w.events.damage.length = 0;
  for (let i = 0; i < 60; i++) update(w, 1 / 60, idle); // one second
  const beamOn = (id) => hitsOn(w, id).filter((e) => e.tick);
  assert.ok(Math.abs(beamOn(2).length - 1 / BEAM_TICK) <= 1, "ten ticks a second");
  const perTick = gunDps(w, w.shotSpec) * h.beam * BEAM_TICK;
  assert.ok(beamOn(2).every((e) => Math.abs(e.amount - perTick) < 1e-6));
  assert.ok(beamOn(1).length > 0, "the aim target burns too");
  assert.equal(beamOn(3).length, 0, "past the reach");
});

test("Deadeye beam turns at most BEAM_TURN a second", () => {
  const w = world([["deadeye-stance", 1]], [enemy(1, 200, 400)]);
  for (let i = 0; i < 40; i++) update(w, 1 / 60, idle);
  const a0 = w.beam.a;
  w.enemies[0].x = 100; w.enemies[0].y = 300; // jump to straight up
  update(w, 1 / 60, idle);
  assert.ok(Math.abs(w.beam.a - a0) <= BEAM_TURN / 60 + 1e-9);
});

test("bounce or lasers: owning one side shuts the other out of every offer", () => {
  const bounce = new Map([["boing-bullets", 1]]), lance = new Map([["needle-nose", 1]]), stance = new Map([["deadeye-stance", 1]]);
  assert.ok(!offerable("needle-nose", bounce) && !offerable("deadeye-stance", bounce));
  assert.ok(!offerable("boing-bullets", lance) && !offerable("boing-bullets", stance));
  assert.ok(offerable("deadeye-stance", lance), "the two lasers go together");
  const day = buildDay("2026-11-09");
  for (const [owned, banned] of [[bounce, ["needle-nose", "deadeye-stance"]], [lance, ["boing-bullets"]]]) {
    const seen = [];
    for (let n = 1; n <= 5; n++) for (let roll = 0; roll < 3; roll++) seen.push(...reelOffers(day, [], n, owned, roll));
    for (let t = 1; t <= 5; t++) for (let i = 0; i < 4; i++) seen.push(...podOffers(day, [], t, i, owned));
    for (let k = 1; k <= 5; k++) seen.push(...rewardOffers(day, [], "e" + k, owned));
    for (const id of banned) assert.ok(!seen.includes(id), `${id} offered beside ${[...owned.keys()]}`);
  }
});
