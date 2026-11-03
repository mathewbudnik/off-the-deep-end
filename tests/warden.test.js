// The Warden (design 2026-11-01 §12.3, slice B3): on Sentinel days the boss braces behind a lane that tracks the diver then
// locks, charges down it (3 hearts), and stands stunned and harmless. From layer 2 it alternates charges with a ground-pound:
// a shockwave ring with a gap (2 hearts). Layer breaks reset it; other strains never do this.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, handleLayerBreaks } from "../src/world.js";
import { bossForDay } from "../src/bosses.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER } from "../src/waves.js";
import { WARDEN, wardenSequence } from "../src/warden.js";
import { skipCue } from "./skip-cue.js";

const SENTINEL = "2026-10-22", HIVE = "2026-10-23", DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };

function bossFloor(key = SENTINEL) {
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
  for (let i = 0; i < max / DT && bossOf(w)?.warden?.phase !== phase; i++) tick(w);
  assert.equal(bossOf(w)?.warden?.phase, phase, `reached ${phase}`);
  return bossOf(w);
}

test("the test days are what they claim", () => {
  assert.equal(bossForDay(SENTINEL), "sentinel");
  assert.equal(bossForDay(HIVE), "hive_mother");
});

test("layer 1 only charges; from layer 2 charges and pounds alternate", () => {
  assert.deepEqual(wardenSequence(0), ["charge"]);
  assert.deepEqual(wardenSequence(1), ["charge", "pound"]);
  assert.deepEqual(wardenSequence(2), ["charge", "pound"]);
});

test("it braces behind a lane that tracks the diver, then locks; nothing hurts during the brace", () => {
  const w = bossFloor(), hp = w.player.hp;
  const b = untilPhase(w, "brace");
  const { x, y } = b;
  for (let i = 0; i < (WARDEN.track - 0.02) / DT; i++) tick(w);
  assert.equal(b.warden.locked, false, "still tracking");
  for (let i = 0; i < 0.05 / DT; i++) tick(w);
  assert.equal(b.warden.locked, true, "locked for the last part of the brace");
  assert.deepEqual([b.x, b.y], [x, y], "it holds still while bracing");
  assert.equal(w.player.hp, hp);
});

test("the charge costs 3 hearts in its lane and nothing beside it", () => {
  for (const beside of [false, true]) {
    const w = bossFloor();
    const b = untilPhase(w, "brace");
    for (let i = 0; i < (WARDEN.track + 0.05) / DT; i++) tick(w);
    const { dx, dy } = b.warden, mid = 110, off = beside ? 90 : 0;
    w.player.x = b.x + dx * mid - dy * off; w.player.y = b.y + dy * mid + dx * off;
    const hp = w.player.hp;
    for (let i = 0; i < 2 / DT && b.warden.phase !== "stunned"; i++) tick(w);
    assert.equal(b.warden.phase, "stunned");
    assert.equal(hp - w.player.hp, beside ? 0 : WARDEN.chargeHearts, beside ? "beside the lane" : "in the lane");
  }
});

test("after a charge it stands stunned for WARDEN.stun s, still and harmless to touch", () => {
  const w = bossFloor();
  const b = untilPhase(w, "stunned");
  const { x, y } = b, hp = w.player.hp;
  for (let i = 0; i < (WARDEN.stun - 0.1) / DT; i++) { w.player.x = b.x; w.player.y = b.y; tick(w); }
  assert.deepEqual([b.x, b.y], [x, y]);
  assert.equal(w.player.hp, hp, "touching a stunned Warden costs nothing");
  for (let i = 0; i < 0.2 / DT; i++) tick(w);
  assert.notEqual(b.warden.phase, "stunned");
});

test("the pound's ring hits a diver it reaches outside its gap, and spares one in the gap", () => {
  for (const inGap of [false, true]) {
    const w = bossFloor();
    const b = untilPhase(w, "brace");
    b.boss.phaseIndex = 1;
    Object.assign(b.warden, { phase: "pound", t: 0, gapAngle: 0, hit: false });
    b.busy = true;
    const r = WARDEN.ringMax * 0.6, a = inGap ? 0 : Math.PI;
    const hp = w.player.hp;
    for (let i = 0; i < (WARDEN.poundWindup + WARDEN.ringTime + 0.05) / DT; i++) { w.player.x = b.x + Math.cos(a) * r; w.player.y = b.y + Math.sin(a) * r; tick(w); }
    assert.equal(hp - w.player.hp, inGap ? 0 : WARDEN.poundHearts, inGap ? "in the gap" : "outside the gap");
  }
});

test("a layer break resets the Warden to idle", () => {
  const w = bossFloor();
  const b = untilPhase(w, "brace");
  w.events.layerBreak.push({ dmgMult: 1 });
  handleLayerBreaks(w);
  assert.equal(b.warden.phase, "idle");
  assert.equal(b.busy, false);
});

test("other strains never brace or charge", () => {
  const w = bossFloor(HIVE);
  for (let i = 0; i < 12 / DT; i++) tick(w);
  assert.equal(bossOf(w)?.warden, undefined);
});

test("the Warden is deterministic for the same day and inputs", () => {
  const trace = () => {
    const w = bossFloor(), out = [];
    for (let i = 0; i < 15 / DT; i++) { tick(w); w.player.hp = w.player.maxHp; if (i % 30 === 0) { const b = bossOf(w); out.push(b ? `${b.warden?.phase}@${b.x.toFixed(1)},${b.y.toFixed(1)}` : "-"); } }
    return out.join(";");
  };
  assert.equal(trace(), trace());
});
