// The boss floor (design 2026-11-02 §2): the boss, a light trickle of grunts and a pack at each layer break; a stalled
// fight ends by the boss enraging (it speeds up) instead of by stronger adds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, handleLayerBreaks, strafeBoss, BOSS_ENRAGE_MAX, ENRAGE_OUTRUN, BREAK_ADDS, BREAK_SECONDS, LAYER_BREAK_HEAL } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER, TIER_SECONDS, FINAL_GRACE_SECONDS } from "../src/waves.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 20;
const idle = { mx: 0, my: 0, dash: false };
const bossFloor = () => {
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  startTier(w, FINAL_TIER); skipCue(w);
  w.bonusMaxHp = 1e9; update(w, DT, idle); w.player.hp = w.player.maxHp;
  return w;
};
const bossOf = (w) => w.enemies.find((e) => e.type === "boss");
// Circles away from the boss: the kiting a stall backstop has to beat.
const kite = (w) => {
  const b = bossOf(w), p = w.player;
  if (!b) return idle;
  const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
  const mx = 0.6 * dx / d - 0.8 * dy / d, my = 0.6 * dy / d + 0.8 * dx / d, m = Math.hypot(mx, my);
  return { mx: mx / m, my: my / m, dash: false };
};

const skipEntrance = (w) => (w.cue?.kind === "entrance" ? skipCue(w) : w); // the boss entrance is a cue, no fight time

test("the boss fights alone: no floor grunts arrive while it lives, until it breaks a layer (Mathew 2026-11-08)", () => {
  const w = bossFloor();
  for (const e of [...w.enemies]) if (e.type !== "boss") w.enemies.splice(w.enemies.indexOf(e), 1);
  for (let i = 0; i < 40 / DT && skipEntrance(w).state === "fight"; i++) {
    w.player.hp = w.player.maxHp; update(w, DT, kite(w));
    if (w.layersBroken) break;
    assert.equal(w.spawnAcc, 0, `no floor spawns queued at ${w.tierT.toFixed(2)} s`);
  }
  assert.ok(bossOf(w), "the boss arrived");
});

test("between attacks the boss circles the diver, then hops the other way at each flip", () => {
  const w = { player: { x: 225, y: 400 } }, def = { speed: 45 };
  const b = { x: 225, y: 275, radius: 40, strafeT: 5, strafeDir: 1, hopT: 0 };
  for (let i = 0; i < 10; i++) strafeBoss(w, b, def, Math.hypot(b.x - 225, b.y - 400), 1, DT);
  assert.ok(Math.abs(b.x - 225) > Math.abs(b.y - 275), `moves across, not in: dx ${b.x - 225}, dy ${b.y - 275}`);
  const side = Math.sign(b.x - 225);
  b.strafeT = 0;
  strafeBoss(w, b, def, Math.hypot(b.x - 225, b.y - 400), 1, DT);
  assert.equal(b.strafeDir, -1, "flipped");
  assert.ok(b.hopT > 0, "the flip is a hop");
  assert.ok(side !== 0);
});

test("a layer break heals at once and sends in BREAK_ADDS grunts after its beat (design §3 beat 3)", () => {
  const w = bossFloor();
  for (const e of [...w.enemies]) if (e.type !== "boss") w.enemies.splice(w.enemies.indexOf(e), 1);
  w.player.hp = 2;
  w.events.layerBreak.push({ x: 1, y: 2, layer: "plating", next: "barrier", dmgMult: 1 });
  handleLayerBreaks(w);
  assert.equal(w.player.hp, 2 + LAYER_BREAK_HEAL);
  assert.equal(w.cue?.kind, "break");
  assert.deepEqual(w.breakFx, { x: 1, y: 2, layer: "plating", next: "barrier" });
  const t = w.tierT;
  for (let i = 0; i < Math.floor(BREAK_SECONDS / DT) - 2; i++) update(w, DT, idle);
  assert.equal(w.state, "cue", "still in the beat");
  assert.equal(w.tierT, t, "no fight time passes");
  assert.equal(w.enemies.filter((e) => e.type !== "boss").length, 0, "the break reads first: no grunts yet");
  for (let i = 0; i < 4; i++) update(w, DT, idle);
  assert.equal(w.state, "fight");
  update(w, DT, idle);
  assert.ok(w.enemies.filter((e) => e.type !== "boss").length >= BREAK_ADDS, "then the new phase opens with a pack");
});

test("a stalled boss enrages: it speeds up past the floor's time, up to BOSS_ENRAGE_MAX", () => {
  const w = bossFloor();
  for (let i = 0; i < 5 / DT; i++) update(w, DT, kite(w));
  const b = bossOf(w);
  assert.equal(b.enrage, 1, "no enrage before the backstop");
  const layerSpeed = b.speedMult;
  w.tierT = TIER_SECONDS + FINAL_GRACE_SECONDS + 32;
  update(w, DT, kite(w));
  assert.ok(b.enrage > 3.9 && b.enrage <= BOSS_ENRAGE_MAX, `enrage ${b.enrage}`);
  assert.equal(b.speedMult, layerSpeed, "enrage stacks with the layer-break speed-up, never replaces it");
  w.tierT += 600;
  update(w, DT, kite(w));
  assert.equal(b.enrage, BOSS_ENRAGE_MAX);
});

test("a fully enraged boss outruns the fastest diver: slows and flinches no longer hold it", () => {
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map([["cheetah-glands", 3], ["last-gasp-glory", 3]]), rngFor(day.seedKey, "run"));
  startTier(w, FINAL_TIER); skipCue(w);
  for (let i = 0; i < 5 / DT && !bossOf(w); i++) { w.player.hp = 1; update(skipEntrance(w), DT, idle); }
  w.tierT = TIER_SECONDS + FINAL_GRACE_SECONDS + 600;
  const b = bossOf(w);
  for (let i = 0; i < 20; i++) {
    for (const e of [...w.enemies]) if (e !== b) w.enemies.splice(w.enemies.indexOf(e), 1);
    Object.assign(w.player, { hp: 1, x: 40, y: 40 }); Object.assign(b, { x: 400, y: 740, busy: false, stunT: 1 });
    b.status.slow = { pct: 0.9, life: 10 };
    update(skipEntrance(w), DT, idle);
    assert.equal(b.enrage, BOSS_ENRAGE_MAX);
    const moved = Math.hypot(b.x - 400, b.y - 740);
    assert.ok(w.stats.speed > 290, `the diver runs at ${w.stats.speed}`);
    assert.ok(moved >= ENRAGE_OUTRUN * w.stats.speed * DT * 0.99, `the boss moved ${moved.toFixed(1)} in a step, the diver runs ${w.stats.speed} u/s`);
  }
});

test("a kiting diver against an unkillable boss still dies before the limit", () => {
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  startTier(w, FINAL_TIER); skipCue(w);
  w.bonusMaxHp = 20; update(w, DT, idle); w.player.hp = w.player.maxHp;
  const limit = TIER_SECONDS + FINAL_GRACE_SECONDS + 120;
  for (let i = 0; i < (limit + 5) / DT && skipEntrance(w).state === "fight"; i++) {
    for (const e of w.enemies) if (e.type === "boss") e.hp = e.maxHp = 1e12;
    update(w, DT, kite(w));
  }
  assert.equal(w.state, "dead");
  assert.ok(w.tierT <= limit, `the boss floor lasted ${w.tierT}s`);
});
