// The Warden (design 2026-11-01 §12.3, slice B3; movesets design 2026-11-04 §4, slice M3): on Sentinel days the boss braces
// behind a lane that tracks the diver then locks, charges down it (3 hearts), and stands stunned and harmless. It bashes a diver
// who hugs it, tosses plates at one who kites, ricochets and pounds from layer 2, triple-charges on layer 3 and locks down once
// near death. Layer breaks reset it; other strains never do this.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, handleLayerBreaks, BOSS_HIT_EXTRA } from "../src/world.js";
import { bossForDay } from "../src/bosses.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER } from "../src/waves.js";
import { WARDEN, wardenMoves } from "../src/warden.js";
import { pickMove } from "../src/boss_moves.js";
import { skipCue } from "./skip-cue.js";

const SENTINEL = "2026-10-26", HIVE = "2026-10-27", DT = 1 / 60;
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
function untilBoss(w) {
  for (let i = 0; i < 15 / DT && !(bossOf(w)?.warden && w.state === "fight"); i++) tick(w); // past the entrance cue
  assert.ok(bossOf(w)?.warden, "the Warden is up");
  return bossOf(w);
}
// Starts a move by hand (the picker's choice depends on where the diver stands): kind is charge, ricochet or triple.
function startCharge(w, kind = "charge") {
  const b = untilBoss(w);
  Object.assign(b.warden, { phase: "brace", kind, left: kind === "triple" ? WARDEN.comboCharges : 1, t: 0, locked: false, bounced: false });
  b.busy = true;
  return b;
}
function untilPhase(w, phase, max = 15) {
  for (let i = 0; i < max / DT && bossOf(w)?.warden?.phase !== phase; i++) tick(w);
  assert.equal(bossOf(w)?.warden?.phase, phase, `reached ${phase}`);
  return bossOf(w);
}

test("the test days are what they claim", () => {
  assert.equal(bossForDay(SENTINEL), "sentinel");
  assert.equal(bossForDay(HIVE), "hive_mother");
});

test("each layer has its moves: layer 2 and 3 each bring a new one", () => {
  assert.deepEqual(wardenMoves(0), ["charge", "bash", "toss"]);
  assert.deepEqual(wardenMoves(1), ["ricochet", "pound", "bash", "toss"]);
  assert.deepEqual(wardenMoves(2), ["triple", "pound", "bash", "toss"]);
});

test("pickMove: range rules first, then a bag of the rest, never the same move twice in a row", () => {
  const rng = rngFor("2026-10-22", "pick"), opts = { close: 100, far: 210, closeMove: "bash", farMove: "toss" };
  const st = {};
  assert.equal(pickMove(st, wardenMoves(1), 50, rng, opts), "bash", "close: bash");
  assert.notEqual(pickMove(st, wardenMoves(1), 50, rng, opts), "bash", "but not twice in a row");
  assert.equal(pickMove({}, wardenMoves(1), 400, rng, opts), "toss", "far: toss");
  const mid = {}, seen = [];
  for (let i = 0; i < 30; i++) seen.push(pickMove(mid, wardenMoves(1), 150, rng, opts));
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
  assert.deepEqual([...new Set(seen)].sort(), ["pound", "ricochet", "toss"], "the bag holds every move but the close one");
});

test("it braces behind a lane that tracks the diver, then locks; nothing hurts during the brace", () => {
  const w = bossFloor(), hp = w.player.hp;
  const b = startCharge(w);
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
    const b = startCharge(w);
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
  startCharge(w);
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
    const b = untilBoss(w);
    b.boss.phaseIndex = 1;
    Object.assign(b.warden, { phase: "pound", t: 0, gapAngle: 0, hit: false });
    b.busy = true;
    const r = WARDEN.ringMax * 0.6, a = inGap ? 0 : Math.PI;
    const hp = w.player.hp;
    for (let i = 0; i < (WARDEN.poundWindup + WARDEN.ringTime + 0.05) / DT; i++) { w.player.x = b.x + Math.cos(a) * r; w.player.y = b.y + Math.sin(a) * r; tick(w); }
    assert.equal(hp - w.player.hp, inGap ? 0 : WARDEN.poundHearts + BOSS_HIT_EXTRA[b.boss.phaseIndex], inGap ? "in the gap" : "outside the gap");
  }
});

test("a layer break resets the Warden to idle", () => {
  const w = bossFloor();
  const b = startCharge(w);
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

test("the bash hits a diver in its cone within reach, and spares one behind it", () => {
  for (const behind of [false, true]) {
    const w = bossFloor();
    const b = untilBoss(w);
    w.player.x = b.x; w.player.y = b.y + b.radius + 30;
    Object.assign(b.warden, { phase: "bash", t: 0, hit: false, dx: 0, dy: 1 }); b.busy = true;
    for (let i = 0; i < (WARDEN.bashLock + 0.02) / DT; i++) { w.player.x = b.x; w.player.y = b.y + b.radius + 30; tick(w); }
    const hp = w.player.hp;
    for (let i = 0; i < (WARDEN.bashWindup + WARDEN.bashRecover) / DT; i++) { w.player.x = b.x; w.player.y = behind ? b.y - b.radius - 30 : b.y + b.radius + 30; tick(w); }
    assert.equal(hp - w.player.hp, behind ? 0 : WARDEN.bashHearts, behind ? "behind" : "in the cone");
    assert.equal(b.warden.phase, "idle");
  }
});

test("a toss marks its spots, hurts a diver standing on one, and leaves plates that expire", () => {
  const w = bossFloor();
  const b = untilBoss(w);
  Object.assign(b.warden, { phase: "toss", t: 0, landed: false, spots: [{ x: 200, y: 600 }, { x: 260, y: 600 }, { x: 140, y: 600 }] }); b.busy = true;
  const hp = w.player.hp;
  for (let i = 0; i < (WARDEN.tossWindup + WARDEN.tossFlight + 0.05) / DT; i++) { w.player.x = 200; w.player.y = 600; tick(w); }
  assert.equal(hp - w.player.hp, WARDEN.plateHearts, "stood on a landing spot");
  const ids = w.props.filter((q) => q.type === "plate").map((q) => q.id);
  assert.equal(ids.length, 3);
  for (let i = 0; i < (WARDEN.plateLife + 0.1) / DT; i++) { tick(w); w.player.hp = w.player.maxHp; }
  assert.equal(w.props.filter((q) => ids.includes(q.id)).length, 0, "plates go after plateLife");
});

test("a charge into a plate shatters it and leaves the Warden stunned for longer", () => {
  const w = bossFloor();
  const b = startCharge(w);
  w.player.x = b.x; w.player.y = Math.min(780, b.y + 200);
  for (let i = 0; i < (WARDEN.track + 0.05) / DT; i++) tick(w);
  const mx = b.x + b.warden.dx * 100, my = b.y + b.warden.dy * 100;
  w.props.push({ type: "plate", x: mx, y: my, id: "p", hp: 4, r: 11, hitT: -Infinity, until: w.t + 99 });
  w.player.x = b.x - b.warden.dy * 150; w.player.y = b.y + b.warden.dx * 150; // out of the lane
  const b2 = untilPhase(w, "stunned", 3);
  assert.equal(w.props.some((q) => q.id === "p"), false, "shattered");
  assert.equal(b2.warden.stunFor, WARDEN.plateStun);
});

test("a ricochet runs to the wall, bounces along its second lane, then stops stunned", () => {
  const w = bossFloor();
  const b = startCharge(w, "ricochet");
  for (let i = 0; i < (WARDEN.brace + 0.02) / DT; i++) tick(w);
  const { bx, by } = b.warden;
  assert.ok(bx != null && by != null, "the bounce lane is known before the charge");
  untilPhase(w, "stunned", 4);
  assert.ok(b.warden.bounced);
  assert.deepEqual([b.x, b.y], [bx, by]);
});

test("a triple charge braces and charges three times, then stops stunned", () => {
  const w = bossFloor();
  const b = startCharge(w, "triple");
  let braces = 1, last = "brace";
  for (let i = 0; i < 8 / DT && b.warden.phase !== "stunned"; i++) { tick(w); if (b.warden.phase === "brace" && last !== "brace") braces++; last = b.warden.phase; }
  assert.equal(b.warden.phase, "stunned");
  assert.equal(braces, WARDEN.comboCharges);
});

test("lockdown: once on layer 3 under a quarter of its hp, three pounds in a row with the gap turning", () => {
  const w = bossFloor();
  const b = untilBoss(w);
  b.boss.phaseIndex = 2;
  Object.assign(b.warden, { phase: "idle", t: 0 });
  const low = () => { b.hp = b.maxHp * 0.2; update(w, DT, idle); };
  low();
  assert.equal(b.warden.phase, "pound");
  assert.equal(b.warden.pounds, WARDEN.lockdownPounds);
  const gaps = [b.warden.gapAngle];
  for (let i = 0; i < 4 / DT && b.warden.phase === "pound"; i++) { const n = b.warden.pounds; low(); w.player.hp = w.player.maxHp; if (b.warden.phase === "pound" && b.warden.pounds !== n) gaps.push(b.warden.gapAngle); }
  assert.equal(gaps.length, WARDEN.lockdownPounds);
  assert.ok(Math.abs(gaps[1] - gaps[0] - WARDEN.lockdownTurn) < 1e-9);
  assert.equal(b.warden.lockdownDone, true, "only once");
});
