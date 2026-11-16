// The Amalgam (design 2026-11-01 §12.3, slice B2; movesets design 2026-11-04 §4, slice M4): on Hive Mother days the boss raises
// tentacles near the diver. Each one warns on the floor, rises and aims (then locks), slams a line for 2 hearts, and retracts.
// It also lobs egg sacs (far), gulps (close), sweeps and burrows from layer 2, cages on layer 3, and blooms once near death.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, handleLayerBreaks, BOSS_HIT_EXTRA } from "../src/world.js";
import { bossForDay } from "../src/bosses.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER } from "../src/waves.js";
import { TENTACLE, AMALGAM, tentaclesPerCycle, amalgamMoves, startAmalgamMove, bloomRect } from "../src/tentacles.js";
import { ARENA } from "../src/world.js";
import { skipCue } from "./skip-cue.js";

const HIVE = "2026-10-27", PRISM = "2026-10-28", DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };

function bossFloor(key = HIVE) {
  const day = buildDay(key);
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  startTier(w, FINAL_TIER); skipCue(w);
  w.plan = { ...w.plan, spawnRate: () => 0 }; // the boss alone: these tests time its attacks, and an add would get in the way
  w.bonusMaxHp = 1e9; update(w, DT, idle); w.player.hp = w.player.maxHp;
  return w;
}
const bossOf = (w) => w.enemies.find((e) => e.type === "boss");
const tick = (w) => { const b = bossOf(w); if (b) b.hp = b.maxHp; w.player.hp = w.player.maxHp; update(w, DT, idle); };
// Steps until the Amalgam is up and fighting (past its entrance cue).
function untilBoss(w) {
  for (let i = 0; i < 15 / DT && !(bossOf(w)?.amalgam && w.state === "fight"); i++) tick(w);
  assert.ok(bossOf(w)?.amalgam, "the Amalgam is up");
  return bossOf(w);
}
// Starts a move by hand (the picker's choice depends on where the diver stands), on the base Amalgam: the day's mutation is off.
function start(w, move, layer = 0) {
  const b = untilBoss(w);
  b.boss.mutation = null; b.tune = undefined;
  b.boss.phaseIndex = layer;
  w.tentacles = [];
  startAmalgamMove(w, b, move);
  return b;
}
function untilTentacle(w) {
  start(w, "slam");
  return w.tentacles[0];
}

test("the test days are what they claim", () => {
  assert.equal(bossForDay(HIVE), "hive_mother");
  assert.equal(bossForDay(PRISM), "prism_core");
});

test("a tentacle warns on the floor near the diver, then aims, and does no damage before its slam", () => {
  const w = bossFloor();
  const t = untilTentacle(w);
  assert.equal(t.phase, "warn");
  assert.ok(Math.hypot(t.x - w.player.x, t.y - w.player.y) <= TENTACLE.near + 1, "near the diver");
  const hp = w.player.hp;
  for (let i = 0; i < (TENTACLE.warn + TENTACLE.aim - 0.05) / DT; i++) { bossOf(w).hp = bossOf(w).maxHp; update(w, DT, idle); }
  assert.equal(t.phase, "aim");
  assert.equal(w.player.hp, hp, "no damage during the warning and the aim");
});

test("standing on the locked line when it slams costs 2 hearts; stepping off it costs nothing", () => {
  for (const stepOff of [false, true]) {
    const w = bossFloor();
    const t = untilTentacle(w);
    for (let i = 0; i < (TENTACLE.warn + TENTACLE.track) / DT + 2; i++) { bossOf(w).hp = bossOf(w).maxHp; update(w, DT, idle); }
    assert.equal(t.locked, true, "the aim is locked");
    const hp = w.player.hp;
    // Put the diver on the locked line, or well beside it, for the rest of the slam.
    const along = 60, side = stepOff ? 60 : 0;
    const place = () => { w.player.x = t.x + t.dx * along - t.dy * side; w.player.y = t.y + t.dy * along + t.dx * side; };
    // The boss is parked in a far corner and adds removed, so only the tentacle can hit.
    for (let i = 0; i < (TENTACLE.aim - TENTACLE.track + TENTACLE.slam + 0.1) / DT; i++) { place(); const b = bossOf(w); b.hp = b.maxHp; b.x = 15; b.y = 15; w.enemies = w.enemies.filter((e) => e.type === "boss"); update(w, DT, idle); }
    assert.equal(hp - w.player.hp, stepOff ? 0 : 2, stepOff ? "beside the line" : "on the line");
  }
});

test("a slam raises one tentacle on layer 1 and two on layers 2 and 3; each layer brings new moves", () => {
  assert.deepEqual([0, 1, 2].map(tentaclesPerCycle), [1, 2, 2]);
  assert.deepEqual(amalgamMoves(0), ["slam", "sacs", "gulp"]);
  assert.deepEqual(amalgamMoves(1), ["slam", "sweep", "burrow", "sacs", "gulp"]);
  assert.deepEqual(amalgamMoves(2), ["cage", "sweep", "burrow", "sacs", "gulp"]);
});

test("egg sacs: a landing spot hurts, a sac left alone hatches swarmers, a dashed-through sac never does", () => {
  for (const dash of [false, true]) {
    const w = bossFloor(), b = start(w, "sacs");
    b.x = 30; b.y = 30;
    const at = { x: w.player.x, y: w.player.y }, hp = w.player.hp;
    for (let i = 0; i < (AMALGAM.sacFlight + 0.05) / DT; i++) { w.player.x = at.x; w.player.y = at.y; update(w, DT, idle); }
    assert.equal(hp - w.player.hp, AMALGAM.sacHearts, "stood on a landing spot");
    const sacs = w.props.filter((q) => q.type === "sac");
    assert.equal(sacs.length, AMALGAM.sacs);
    if (dash) w.props = w.props.filter((q) => q.type !== "sac"); // as hitProp leaves it when a dash smashes through
    b.amalgam.t = 99; // no next move while the sacs ripen
    const before = w.enemies.filter((e) => e.type === "swarmer").length + w.killLog.length;
    for (let i = 0; i < (AMALGAM.sacTime - 0.2) / DT; i++) tick(w);
    const left = w.props.filter((q) => q.type === "sac").length; // darts crossing a sac can break it first
    for (let i = 0; i < 0.3 / DT; i++) tick(w);
    const hatched = w.enemies.filter((e) => e.type === "swarmer").length + w.killLog.length - before;
    assert.equal(hatched, left * AMALGAM.sacHatch);
    assert.ok(dash ? left === 0 : left >= 1);
  }
});

test("the gulp draws the diver in, bites within its reach, then stays open and harmless", () => {
  const w = bossFloor(), b = start(w, "gulp");
  w.enemies = [b];
  w.player.x = b.x + b.radius + 60; w.player.y = b.y;
  const d0 = Math.hypot(w.player.x - b.x, w.player.y - b.y), hp = w.player.hp;
  for (let i = 0; i < (AMALGAM.gulpPull - 0.05) / DT; i++) { b.hp = b.maxHp; update(w, DT, idle); }
  assert.ok(Math.hypot(w.player.x - b.x, w.player.y - b.y) < d0 - 20, "pulled in");
  for (let i = 0; i < 0.1 / DT; i++) { b.hp = b.maxHp; update(w, DT, idle); }
  assert.equal(hp - w.player.hp, AMALGAM.gulpHearts, "bitten");
  assert.equal(b.contactHearts, 0, "open after the bite");
});

test("the sweep hits a diver in the half facing them and spares one behind", () => {
  for (const behind of [false, true]) {
    const w = bossFloor(), b = start(w, "sweep", 1);
    w.enemies = [b];
    const dir = b.amalgam.facing, r = 150 * (behind ? -1 : 1);
    const place = () => { w.player.x = b.x + Math.cos(dir) * r; w.player.y = b.y + Math.sin(dir) * r; };
    const hp = w.player.hp;
    for (let i = 0; i < (AMALGAM.sweepTell + AMALGAM.sweepTime + 0.1) / DT; i++) { place(); b.hp = b.maxHp; update(w, DT, idle); }
    assert.equal(hp - w.player.hp, behind ? 0 : AMALGAM.sweepHearts + BOSS_HIT_EXTRA[b.boss.phaseIndex]);
  }
});

test("the burrow trails the diver, erupts on its locked spot, and leaves the boss stuck and harmless", () => {
  for (const moved of [false, true]) {
    const w = bossFloor(), b = start(w, "burrow", 1);
    w.enemies = [b];
    const hp = w.player.hp, trail = AMALGAM.burrowSink + AMALGAM.burrowTrail;
    for (let i = 0; i < trail / DT; i++) { b.hp = b.maxHp; update(w, DT, idle); }
    assert.ok(b.amalgam.under, "under the floor");
    if (moved) { w.player.x += AMALGAM.burrowR + 30; }
    for (let i = 0; i < (AMALGAM.burrowLock + 0.05) / DT; i++) { b.hp = b.maxHp; update(w, DT, idle); }
    assert.equal(hp - w.player.hp, moved ? 0 : AMALGAM.burrowHearts + BOSS_HIT_EXTRA[b.boss.phaseIndex], moved ? "stepped out of the ring" : "in the ring");
    assert.equal(b.contactHearts, 0, "stuck and harmless");
  }
});

test("the cage rings the diver with one gap, every tentacle aimed at its centre", () => {
  const w = bossFloor(), b = start(w, "cage", 2);
  assert.equal(w.tentacles.length, AMALGAM.cageRing - 1);
  const c = { x: w.player.x, y: w.player.y };
  for (const t of w.tentacles) {
    assert.ok(t.fixed && t.locked);
    assert.ok(Math.abs(Math.hypot(t.x - c.x, t.y - c.y) - TENTACLE.ringR) < 1);
  }
  const exit = { x: c.x + Math.cos(b.amalgam.gapAngle) * (TENTACLE.ringR + 10), y: c.y + Math.sin(b.amalgam.gapAngle) * (TENTACLE.ringR + 10) };
  w.enemies = [b];
  const hp = w.player.hp;
  for (let i = 0; i < 3 / DT && w.tentacles.length; i++) { w.player.x = exit.x; w.player.y = exit.y; b.hp = b.maxHp; b.x = 20; b.y = 20; update(w, DT, idle); } // the cage's life only: layer 3's next move comes sooner (boss_moves.js LAYER_PACE)
  assert.equal(w.player.hp, hp, "out through the gap");
});

test("the bloom: once on layer 3 under a quarter of its hp, the walls close in and stay", () => {
  const w = bossFloor(), b = untilBoss(w);
  b.boss.phaseIndex = 2;
  Object.assign(b.amalgam, { phase: "idle", t: 0 });
  b.hp = b.maxHp * 0.2; update(w, DT, idle);
  assert.ok(w.bloom, "it blooms");
  w.player.x = 10; w.player.y = 10;
  const hp = w.player.hp;
  for (let i = 0; i < (AMALGAM.bloomTell + 0.1) / DT; i++) { b.hp = b.maxHp * 0.2; if (i < 5) { w.player.x = 10; w.player.y = 10; } update(w, DT, idle); }
  const r = bloomRect(w);
  assert.ok(w.player.x >= r.x0 && w.player.y >= r.y0, "pushed inside the bloom");
  assert.equal(hp - w.player.hp, AMALGAM.bloomHearts + BOSS_HIT_EXTRA[2], "caught as it rose");
  assert.deepEqual([r.x0, r.x1], [AMALGAM.bloomInset, ARENA.w - AMALGAM.bloomInset]);
  b.boss.dead = true; update(w, DT, idle); // the Amalgam falls: its wall must not stay up into endless (Mathew 2026-11-09)
  assert.equal(w.bloom, null, "the bloom goes with the boss");
  assert.equal(bloomRect(w).x0, 0, "the whole arena is open again");
});

test("a layer break cancels every live tentacle", () => {
  const w = bossFloor();
  untilTentacle(w);
  assert.ok(w.tentacles.length);
  w.events.layerBreak.push({ dmgMult: 1 });
  handleLayerBreaks(w);
  assert.equal(w.tentacles.length, 0);
});

test("other strains raise no tentacles (until their own slices)", () => {
  const w = bossFloor(PRISM);
  for (let i = 0; i < 12 / DT; i++) { const b = bossOf(w); if (b) b.hp = b.maxHp; update(w, DT, idle); }
  assert.equal(w.tentacles?.length ?? 0, 0);
});

test("the tentacles are deterministic for the same day and inputs", () => {
  const trace = () => {
    const w = bossFloor(), out = [];
    for (let i = 0; i < 15 / DT; i++) { const b = bossOf(w); if (b) b.hp = b.maxHp; w.player.hp = w.player.maxHp; update(w, DT, idle); if (i % 30 === 0) out.push((w.tentacles ?? []).map((t) => `${t.phase}@${t.x.toFixed(1)},${t.y.toFixed(1)}`).join("|")); }
    return out.join(";");
  };
  assert.equal(trace(), trace());
});
