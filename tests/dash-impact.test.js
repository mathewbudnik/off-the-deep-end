import test from "node:test";
import assert from "node:assert/strict";
import { onDash, onDashThrough, onDashTrailStep, DASH_THROUGH_SCALE, LAYER_RESIST } from "../src/combat.js";
import { createWorld, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { createBoss } from "../src/bosses.js";
import { skipCue } from "./skip-cue.js";

const makeWorld = (ownedList = []) => {
  const day = buildDay("2026-10-24");
  const owned = new Map(ownedList);
  return skipCue(createWorld(day, owned, rngFor(day.seedKey, "run")));
};

test("onDashThrough deals scaled collision ram damage to boss layers", () => {
  const world = makeWorld([["quake-boots", 1]]);
  const boss = createBoss("sentinel", 1);
  const bossEnemy = {
    type: "boss",
    boss,
    x: 100,
    y: 100,
    radius: 34,
    hp: boss.hp,
    maxHp: boss.maxHp,
    status: {},
  };
  world.enemies.push(bossEnemy);

  const initialHp = boss.hp;
  onDashThrough(world, bossEnemy);
  
  assert.ok(boss.hp < initialHp, "Boss hp should decrease on dash through with Quake Boots");
  const damageTaken = initialHp - boss.hp;
  // Base damage 10, quake boots 3x, scaled by DASH_THROUGH_SCALE (tuned 2026-11-03 to hold the balance bounds), bossDashMult 2.5x, layer resist 0.5x
  const expected = 10 * 3 * DASH_THROUGH_SCALE * 2.5 * LAYER_RESIST;
  assert.ok(Math.abs(damageTaken - expected) < 1, `Damage dealt (${damageTaken}) should be ${expected}`);
});

test("onDashTrailStep creates continuous burn trail zone along the dash wake", () => {
  const world = makeWorld([["skid-marks", 1]]);
  
  assert.equal(world.effects.length, 0);
  onDashTrailStep(world, 150, 200);
  
  assert.equal(world.effects.length, 1);
  const trail = world.effects[0];
  assert.equal(trail.kind, "zone");
  assert.equal(trail.isTrail, true);
  assert.equal(trail.x, 150);
  assert.equal(trail.y, 200);
  assert.ok(trail.dps > 0);
});

test("Shadow Legion decoy holograms spawn in a tactical fanned formation", () => {
  const world = makeWorld([["shadow-legion", 1]]);
  world.player.x = 200;
  world.player.y = 200;
  
  // Dash heading east
  onDash(world, { x: 1, y: 0 });
  
  const clones = world.effects.filter((e) => e.kind === "clone");
  assert.equal(clones.length, 5, "Should spawn 5 clones");
  
  // Clones should NOT share the exact same coordinates
  const coords = clones.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`);
  const uniqueCoords = new Set(coords);
  assert.equal(uniqueCoords.size, 5, "All 5 clones should have distinct tactical coordinates");
});

test("Shadow Legion decoy holograms fire with laser tracer cues during fight update", () => {
  const world = makeWorld([["shadow-legion", 1]]);
  world.state = "fight";
  world.stats.fireRate = 4.0; // 4 shots per second
  world.events.blasts = [];

  // Spawn clone
  world.effects.push({
    kind: "clone",
    x: 100,
    y: 100,
    life: 6,
    timer: 0,
    cloneId: 0
  });

  // Target enemy
  const enemy = {
    id: 1,
    type: "swarmer",
    x: 140,
    y: 100,
    radius: 12,
    hp: 100,
    maxHp: 100,
    status: {},
    mode: "chase",
  };
  world.enemies.push(enemy);

  // Update world for enough time to trigger clone fire
  update(world, 0.8, { swimHeading: 0, swimSpeed: 0 });
  
  assert.ok(enemy.hp < 100, "Enemy should have taken damage from clone fire");
  const tracer = world.events.blasts.find((b) => b.kind === "arc");
  assert.ok(tracer, "Clone should emit holographic laser tracer arc");
  assert.equal(tracer.x, 100);
  assert.equal(tracer.y, 88);
});

test("Enemies are attracted to nearby hologram decoys during fight update", () => {
  const world = makeWorld([["shadow-legion", 1]]);
  world.state = "fight";
  world.player.x = 400;
  world.player.y = 400;
  
  // Hologram clone at (100, 100)
  world.effects.push({
    kind: "clone",
    x: 100,
    y: 100,
    life: 6,
    timer: 0
  });

  // Enemy closer to clone than player
  const enemy = {
    id: 1,
    type: "swarmer",
    x: 120,
    y: 100,
    radius: 12,
    hp: 10,
    maxHp: 10,
    status: {},
    speed: 50,
    mode: "chase",
  };
  world.enemies.push(enemy);

  // Move enemies towards their target
  const initialDist = Math.hypot(enemy.x - 100, enemy.y - 100);
  update(world, 0.1, { swimHeading: 0, swimSpeed: 0 });
  const newDist = Math.hypot(enemy.x - 100, enemy.y - 100);
  
  assert.ok(newDist < initialDist, "Enemy should move towards the decoy clone");
});

test("a dash-through item lengthens the dash's i-frames so ramming a crowd is safe; other builds keep the short ones", async () => {
  const { DASH_IFRAMES, DASH_THROUGH_IFRAMES } = await import("../src/world.js");
  for (const [owned, want] of [[[], DASH_IFRAMES], [[["shadow-legion", 3]], DASH_IFRAMES], [[["barnacle-boots", 1]], DASH_THROUGH_IFRAMES], [[["quake-boots", 1]], DASH_THROUGH_IFRAMES], [[["phase-stomp", 1]], DASH_THROUGH_IFRAMES], [[["skid-marks", 1]], DASH_THROUGH_IFRAMES]]) {
    const w = makeWorld(owned);
    w.enemies.length = 0;
    update(w, 1 / 60, { mx: 1, my: 0, dash: true });
    assert.ok(Math.abs(w.iframes - want) < 0.02, `${owned.map(([id]) => id).join() || "no items"}: iframes ${w.iframes}, want ${want}`);
  }
  assert.ok(DASH_THROUGH_IFRAMES > DASH_IFRAMES);
});
