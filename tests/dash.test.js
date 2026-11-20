// Dash items that matter (design 2026-11-02 V2b): burns and streaks scale with the build's damage, shockwaves hit harder,
// and Barnacle Boots builds rupture on every foe the dash passes through.
import test from "node:test";
import assert from "node:assert/strict";
import { resolveHit, onDash, onDashEnd, tickEffects } from "../src/combat.js";
import { buildStats, baseStats, getAugment } from "../src/augments.js";
import { createWorld, startTier, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";
import { STATUS } from "../src/status.js";

const NEVER = () => 0.99, BASE = baseStats().damage;
const enemy = (id, x, y, extra = {}) => ({ id, type: "lunger", x, y, hp: 1e6, maxHp: 1e6, radius: 8, xp: 1, status: {}, ...extra });
function makeWorld({ owned = [], enemies = [], damage = BASE } = {}) {
  const map = new Map(owned.map((o) => (Array.isArray(o) ? o : [o, 1])));
  return {
    t: 0, lastKillHealT: -Infinity, rng: NEVER, player: { x: 0, y: 0, hp: 50, maxHp: 100, xp: 0, level: 1 },
    owned: map, stats: { ...buildStats(map, 1), damage, crit: 0 }, enemies, effects: [], helpers: [],
    events: { firstReaction: null, seen: new Set(), damage: [], kills: [], blasts: [] }, kills: 0,
  };
}
const atk = (w) => ({ stats: w.stats, owned: w.owned, rng: w.rng });

test("burn scales with the build's damage: double damage, double burn", () => {
  const burnAt = (damage) => { const t = enemy(1, 20, 0), w = makeWorld({ owned: ["smoldering-spit"], enemies: [t], damage }); resolveHit(atk(w), t, 1, w); return t.status.burn.dps; };
  assert.equal(burnAt(BASE), getAugment("smoldering-spit").hooks[0].dps, "unchanged at base damage");
  assert.equal(burnAt(BASE * 2), 2 * burnAt(BASE));
});

test("Skid Marks' streak burns at 2.2x the build's damage per second, scaling with it", () => { // 1.5 -> 2.2 (item pass I2)
  const trailAt = (damage) => { const w = makeWorld({ owned: ["skid-marks"], damage }); onDash(w); return w.effects.find((e) => e.kind === "zone").dps; };
  assert.equal(trailAt(BASE), 2.2 * BASE);
  assert.equal(trailAt(BASE * 3), 2.2 * BASE * 3);
});

test("Quake Boots' slam hits for 3.5x damage where the dash ends, nothing where it starts", () => { // item pass I2 (was 3x at the start)
  const t = enemy(1, 30, 0), w = makeWorld({ owned: ["quake-boots"], enemies: [t] });
  onDash(w);
  assert.equal(t.hp, 1e6);
  onDashEnd(w);
  assert.equal(1e6 - t.hp, 3.5 * BASE);
});

test("Barnacle Boots: a dash builds rupture once on every foe it passes through, none it misses", () => {
  const day = buildDay("2026-10-22");
  const w = createWorld(day, new Map([["barnacle-boots", 1]]), rngFor(day.seedKey, "run"));
  startTier(w, 1); skipCue(w);
  w.plan = { ...w.plan, spawnRate: () => 0 }; w.spawnAcc = 0;
  w.enemies.length = 0; w.bonusMaxHp = 1e9;
  const p = w.player;
  const mk = (id, x, y) => ({ id, type: "lunger", x, y, hp: 1e6, maxHp: 1e6, radius: 10, xp: 1, speed: 0, status: {}, dmgMult: 0, hpMult: 1, meters: { rupture: { v: 0, need: 1e9 } } }); // a meter that never fills, so the buildup stays readable
  const onPath = mk(9001, p.x + 40, p.y), offPath = mk(9002, p.x + 40, p.y + 90);
  w.enemies.push(onPath, offPath);
  w.moveFacing = [1, 0];
  update(w, 1 / 60, { mx: 1, my: 0, dash: true });
  for (let i = 0; i < 20; i++) update(w, 1 / 60, { mx: 1, my: 0, dash: false });
  const amount = getAugment("barnacle-boots").hooks[0].amount;
  const v = onPath.meters?.rupture?.v ?? 0, drained = (21 / 60) * STATUS.decay; // a grunt's meter drains between hits
  assert.ok(v <= amount && v >= amount - drained - 1e-9, `built once, not once per frame of contact: ${v}`);
  assert.equal(offPath.meters?.rupture?.v ?? 0, 0);
});
