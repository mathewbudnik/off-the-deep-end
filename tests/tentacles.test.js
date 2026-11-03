// The Amalgam's tentacles (design 2026-11-01 §12.3, slice B2): on Hive Mother days the boss raises tentacles near the diver.
// Each one warns on the floor, rises and aims (then locks), slams a line for 2 hearts, and retracts. One per cycle on layer 1,
// two staggered on layer 2, three in a ring on layer 3; one brood of at most 3 swarmers per layer; a layer break cancels them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, handleLayerBreaks } from "../src/world.js";
import { bossForDay } from "../src/bosses.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER } from "../src/waves.js";
import { TENTACLE, tentaclesPerCycle } from "../src/tentacles.js";
import { skipCue } from "./skip-cue.js";

const HIVE = "2026-10-23", PRISM = "2026-10-24", DT = 1 / 60;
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
// Steps until the first tentacle exists (the boss arrives at 2 s, then the first cycle starts).
function untilTentacle(w, max = 10) {
  for (let i = 0; i < max / DT && !w.tentacles?.length; i++) { const b = bossOf(w); if (b) b.hp = b.maxHp; update(w, DT, idle); }
  assert.ok(w.tentacles?.length, "a tentacle appeared");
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

test("layer 1 raises one tentacle per cycle, layer 2 two, layer 3 three", () => {
  assert.deepEqual([0, 1, 2].map(tentaclesPerCycle), [1, 2, 3]);
});

test("one brood of at most 3 swarmers per layer, never more", () => {
  const w = bossFloor();
  for (let i = 0; i < 20 / DT; i++) { const b = bossOf(w); if (b) b.hp = b.maxHp; w.player.hp = w.player.maxHp; update(w, DT, idle); }
  const adds = w.enemies.filter((e) => e.type !== "boss").length + w.killLog.length;
  assert.ok(adds >= 1 && adds <= 3, `${adds} adds on layer 1`);
});

test("a layer break cancels every live tentacle", () => {
  const w = bossFloor();
  untilTentacle(w);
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
