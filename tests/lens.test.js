// The Lens (design 2026-11-01 §12.3, slice B4): on Prism Core days the boss holds still and shows a beam and the 90° it will
// sweep, then sweeps it over 2 s (2 hearts, once). Between sweeps it fires a crystal fan (1 heart a shard): 3 shards on layer
// 1, 5 from layer 2; on layer 3 two beams 180° apart sweep together. Layer breaks reset it; other strains never do this.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, handleLayerBreaks } from "../src/world.js";
import { bossForDay } from "../src/bosses.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER } from "../src/waves.js";
import { LENS, lensBeams, lensFan } from "../src/lens.js";
import { skipCue } from "./skip-cue.js";

const PRISM = "2026-10-24", SENTINEL = "2026-10-22", DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };

function bossFloor(key = PRISM) {
  const day = buildDay(key);
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  startTier(w, FINAL_TIER); skipCue(w);
  w.plan = { ...w.plan, spawnRate: () => 0 }; // the boss alone: these tests time its attacks, and an add would get in the way
  w.bonusMaxHp = 1e9; update(w, DT, idle); w.player.hp = w.player.maxHp;
  return w;
}
const bossOf = (w) => w.enemies.find((e) => e.type === "boss");
const tick = (w) => { const b = bossOf(w); if (b) b.hp = b.maxHp; update(w, DT, idle); };
function untilPhase(w, phase, max = 15) {
  for (let i = 0; i < max / DT && bossOf(w)?.lens?.phase !== phase; i++) tick(w);
  assert.equal(bossOf(w)?.lens?.phase, phase, `reached ${phase}`);
  return bossOf(w);
}
// Keeps the diver where a test put it (the sim's own push-back and i-frames aside).
const pin = (w, x, y) => { w.player.x = x; w.player.y = y; };

test("the test days are what they claim", () => {
  assert.equal(bossForDay(PRISM), "prism_core");
  assert.equal(bossForDay(SENTINEL), "sentinel");
});

test("one beam until layer 3, then two; the fan is 3 shards on layer 1 and 5 after", () => {
  assert.deepEqual([0, 1, 2].map(lensBeams), [1, 1, 2]);
  assert.deepEqual([0, 1, 2].map(lensFan), [3, 5, 5]);
});

test("the tell holds the Lens still, shows the sweep, and hurts nothing", () => {
  const w = bossFloor(), hp = w.player.hp;
  const b = untilPhase(w, "tell");
  const { x, y } = b;
  assert.equal(Math.abs(b.lens.to - b.lens.from), LENS.sweepArc, "the warning shows the whole 90° it will cover");
  for (let i = 0; i < (LENS.tell - 0.05) / DT; i++) tick(w);
  assert.equal(b.lens.phase, "tell");
  assert.deepEqual([b.x, b.y], [x, y]);
  assert.equal(w.player.hp, hp);
});

test("the sweep passes over where the diver stood and costs 2 hearts once; out of reach it costs nothing", () => {
  for (const far of [false, true]) {
    const w = bossFloor();
    const b = untilPhase(w, "tell");
    const a = (b.lens.from + b.lens.to) / 2, r = far ? LENS.length + 30 : LENS.length * 0.6;
    const px = b.x + Math.cos(a) * r, py = b.y + Math.sin(a) * r, hp = w.player.hp;
    for (let i = 0; i < (LENS.tell + LENS.sweep + 0.1) / DT; i++) { pin(w, px, py); tick(w); }
    assert.equal(hp - w.player.hp, far ? 0 : LENS.beamHearts, far ? "beyond the beam" : "in the sweep");
  }
});

test("on layer 3 two beams sweep 180° apart", () => {
  const w = bossFloor();
  const b = untilPhase(w, "tell");
  b.boss.phaseIndex = 2;
  Object.assign(b.lens, { phase: "idle", t: 0 });
  const l = untilPhase(w, "sweep").lens;
  assert.equal(l.beams.length, 2);
  assert.ok(Math.abs(Math.abs(l.beams[1] - l.beams[0]) - Math.PI) < 1e-9);
});

test("after a sweep it fires its crystal fan: shards worth 1 heart each, never more than 10 boss bullets", () => {
  const w = bossFloor();
  const b = untilPhase(w, "fan");
  pin(w, b.x + 400, b.y); // keep the shards from landing during the count
  const before = w.enemyShots.filter((s) => s.crystal).length;
  for (let i = 0; i < (LENS.fanTell + 0.05) / DT; i++) tick(w);
  const shards = w.enemyShots.filter((s) => s.crystal);
  assert.equal(shards.length - before, lensFan(b.boss.phaseIndex));
  assert.ok(shards.length <= LENS.maxBullets);
});

test("a layer break resets the Lens to idle and clears its shards", () => {
  const w = bossFloor();
  const b = untilPhase(w, "tell");
  w.enemyShots.push({ x: 0, y: 0, vx: 0, vy: 0, life: 4, crystal: true });
  w.events.layerBreak.push({ dmgMult: 1 });
  handleLayerBreaks(w);
  assert.equal(b.lens.phase, "idle");
  assert.equal(b.busy, false);
  assert.equal(w.enemyShots.filter((s) => s.crystal).length, 0);
});

test("other strains never sweep", () => {
  const w = bossFloor(SENTINEL);
  for (let i = 0; i < 12 / DT; i++) tick(w);
  assert.equal(bossOf(w)?.lens, undefined);
});

test("the Lens is deterministic for the same day and inputs", () => {
  const trace = () => {
    const w = bossFloor(), out = [];
    for (let i = 0; i < 15 / DT; i++) { tick(w); w.player.hp = w.player.maxHp; if (i % 30 === 0) { const l = bossOf(w)?.lens; out.push(l ? `${l.phase}:${(l.beams?.[0] ?? 0).toFixed(3)}` : "-"); } }
    return out.join(";");
  };
  assert.equal(trace(), trace());
});
