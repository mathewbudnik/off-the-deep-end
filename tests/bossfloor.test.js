// The boss floor (design 2026-11-01 §12.2): only the boss, no ordinary spawns, no layer-break swarmer burst, and a stalled
// fight ends by the boss enraging (it speeds up) instead of by stronger adds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, handleLayerBreaks, BOSS_ENRAGE_MAX } from "../src/world.js";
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

test("the boss floor holds only the boss: no ordinary spawns, not even an opening burst", () => {
  const w = bossFloor();
  for (let i = 0; i < 40 / DT && w.state === "fight"; i++) { w.player.hp = w.player.maxHp; update(w, DT, kite(w)); }
  assert.ok(bossOf(w), "the boss arrived");
  assert.deepEqual(w.enemies.filter((e) => e.type !== "boss").map((e) => e.type), []);
});

test("a layer break still heals, but brings no swarmers", () => {
  const w = bossFloor();
  w.player.hp = 2;
  w.events.layerBreak.push({ dmgMult: 1 });
  handleLayerBreaks(w);
  assert.equal(w.player.hp, 4);
  assert.equal(w.enemies.filter((e) => e.type !== "boss").length, 0);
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

test("a kiting diver against an unkillable boss still dies before the limit", () => {
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  startTier(w, FINAL_TIER); skipCue(w);
  w.bonusMaxHp = 20; update(w, DT, idle); w.player.hp = w.player.maxHp;
  const limit = TIER_SECONDS + FINAL_GRACE_SECONDS + 120;
  for (let i = 0; i < (limit + 5) / DT && w.state === "fight"; i++) {
    for (const e of w.enemies) if (e.type === "boss") e.hp = e.maxHp = 1e12;
    update(w, DT, kite(w));
  }
  assert.equal(w.state, "dead");
  assert.ok(w.tierT <= limit, `the boss floor lasted ${w.tierT}s`);
});
