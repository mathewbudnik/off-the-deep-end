// The Lens (design 2026-11-01 §12.3, slice B4; movesets design 2026-11-04 §4, slice M5): on Prism Core days the boss holds
// still and shows a beam and the 90° it will sweep, then sweeps it over 2 s (2 hearts, once). It fans crystal shards at a far
// diver, sets crystals that bend its beams, twin-sweeps and spirals from layer 2, cages on layer 3, and overloads once near
// death. Layer breaks reset it; other strains never do this.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, handleLayerBreaks, BOSS_HIT_EXTRA } from "../src/world.js";
import { bossForDay } from "../src/bosses.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER } from "../src/waves.js";
import { LENS, lensBeams, lensFan, lensMoves, startLensMove, beamPath, inShadow } from "../src/lens.js";
import { skipCue } from "./skip-cue.js";

const PRISM = "2026-10-28", SENTINEL = "2026-10-26", DT = 1 / 60;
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
function untilBoss(w) {
  for (let i = 0; i < 15 / DT && !(bossOf(w)?.lens && w.state === "fight"); i++) tick(w); // past the entrance cue
  assert.ok(bossOf(w)?.lens, "the Lens is up");
  return bossOf(w);
}
// Starts a move by hand (the picker's choice depends on where the diver stands).
function start(w, move, layer = 0) {
  const b = untilBoss(w);
  b.boss.phaseIndex = layer;
  startLensMove(w, b, move);
  return b;
}
// Keeps the diver where a test put it (the sim's own push-back and i-frames aside).
const pin = (w, x, y) => { w.player.x = x; w.player.y = y; };

test("the test days are what they claim", () => {
  assert.equal(bossForDay(PRISM), "prism_core");
  assert.equal(bossForDay(SENTINEL), "sentinel");
});

test("each layer brings new moves; the fan is 3 shards on layer 1 and 5 after", () => {
  assert.deepEqual(lensMoves(0), ["sweep", "fan", "refract"]);
  assert.deepEqual(lensMoves(1), ["sweep", "twin", "spiral", "fan", "refract"]);
  assert.deepEqual(lensMoves(2), ["cage", "twin", "spiral", "fan", "refract"]);
  assert.deepEqual([0, 1, 2].map(lensFan), [3, 5, 5]);
  assert.deepEqual([0, 1, 2].map(lensBeams), [1, 1, 2]);
});

test("the tell holds the Lens still, shows the sweep, and hurts nothing", () => {
  const w = bossFloor(), hp = w.player.hp;
  const b = start(w, "sweep");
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
    const b = start(w, "sweep");
    const a = (b.lens.from + b.lens.to) / 2, r = far ? LENS.length + 30 : LENS.length * 0.6;
    const px = b.x + Math.cos(a) * r, py = b.y + Math.sin(a) * r, hp = w.player.hp;
    for (let i = 0; i < (LENS.tell + LENS.sweep + 0.1) / DT; i++) { pin(w, px, py); tick(w); }
    assert.equal(hp - w.player.hp, far ? 0 : LENS.beamHearts, far ? "beyond the beam" : "in the sweep");
  }
});

test("the twin sweeps two beams 180° apart", () => {
  const w = bossFloor();
  start(w, "twin", 1);
  const l = untilPhase(w, "sweep").lens;
  assert.equal(l.beams.length, 2);
  assert.ok(Math.abs(Math.abs(l.beams[1] - l.beams[0]) - Math.PI) < 1e-9);
});

test("after a sweep it fires its crystal fan: shards worth 1 heart each, never more than 10 boss bullets", () => {
  const w = bossFloor();
  const b = start(w, "fan");
  pin(w, b.x + 400, b.y); // keep the shards from landing during the count
  const before = w.enemyShots.filter((s) => s.crystal).length;
  for (let i = 0; i < (LENS.fanTell + 0.05) / DT; i++) tick(w);
  const shards = w.enemyShots.filter((s) => s.crystal);
  assert.equal(shards.length - before, lensFan(b.boss.phaseIndex));
  assert.ok(shards.length <= LENS.maxBullets);
});

test("a layer break resets the Lens to idle and clears its shards", () => {
  const w = bossFloor();
  const b = start(w, "sweep");
  start(w, "refract");
  assert.ok(w.props.some((q) => q.type === "crystal"));
  Object.assign(b.lens, { phase: "tell", t: 0 }); b.busy = true;
  w.enemyShots.push({ x: 0, y: 0, vx: 0, vy: 0, life: 4, crystal: true });
  w.events.layerBreak.push({ dmgMult: 1 });
  handleLayerBreaks(w);
  assert.equal(b.lens.phase, "idle");
  assert.equal(b.busy, false);
  assert.equal(w.enemyShots.filter((s) => s.crystal).length, 0);
  assert.equal(w.props.some((q) => q.type === "crystal"), false, "its crystals go with the layer");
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

test("a beam that meets a crystal leaves it along the crystal's facet, LENS.length long in all", () => {
  const c = { x: 100, y: 0, r: 12, aim: Math.PI / 2 };
  const segs = beamPath(0, 0, 0, [c]);
  assert.equal(segs.length, 2);
  assert.deepEqual([segs[0].x2, segs[0].y2], [100, 0]);
  assert.ok(Math.abs(segs[1].x2 - 100) < 1e-9 && Math.abs(segs[1].y2 - (LENS.length - 100)) < 1e-9, "bent down the facet");
  assert.equal(beamPath(0, 0, Math.PI, [c]).length, 1, "a crystal behind the beam does nothing");
});

test("refract sets crystals that bend the sweep onto a diver the straight beam would miss", () => {
  const w = bossFloor(), b = start(w, "refract");
  const cs = w.props.filter((q) => q.type === "crystal");
  assert.equal(cs.length, LENS.crystals);
  const c = cs[0], a = Math.atan2(c.y - b.y, c.x - b.x), d = Math.hypot(c.x - b.x, c.y - b.y);
  c.aim = a + Math.PI / 2; // send the bend square off the beam
  const px = c.x + Math.cos(c.aim) * 40, py = c.y + Math.sin(c.aim) * 40;
  w.enemies = [b]; b.busy = true;
  Object.assign(b.lens, { phase: "sweep", t: 0, from: a - 0.01, to: a + 0.01, twin: false, hit: false, beams: [a] });
  const hp = w.player.hp;
  for (let i = 0; i < 0.3 / DT; i++) { pin(w, px, py); b.x = b.x; tick(w); }
  assert.ok(d < LENS.length);
  assert.equal(hp - w.player.hp, LENS.beamHearts, "hit by the bent beam");
});

test("the spiral fires turning volleys of shards, then the Lens is dizzy and harmless", () => {
  const w = bossFloor(), b = start(w, "spiral", 1);
  w.enemies = [b];
  for (let i = 0; i < (LENS.spiralTell + 0.5) / DT; i++) { pin(w, b.x + 400, b.y); tick(w); }
  assert.ok(w.enemyShots.filter((s) => s.spiral).length >= LENS.spiralArms * 3);
  for (let i = 0; i < (LENS.spiralTime - 0.4) / DT; i++) { pin(w, b.x + 400, b.y); tick(w); }
  assert.equal(b.lens.phase, "dizzy");
  assert.equal(b.contactHearts, 0);
  assert.ok(w.enemyShots.filter((s) => s.spiral).length <= LENS.spiralCap);
});

test("the cage rings the Lens with crystals and beams that turn; a diver between the beams is safe", () => {
  for (const onBeam of [true, false]) {
    const w = bossFloor(), b = start(w, "cage", 2);
    w.enemies = [b];
    const cs = w.props.filter((q) => q.type === "crystal");
    assert.equal(cs.length, LENS.cageRing);
    const c = cs[0], hp = w.player.hp;
    // On a spoke just after it goes live, or out beyond the ring where no beam reaches.
    const spot = onBeam ? { x: (b.lens.cx + c.x) / 2, y: (b.lens.cy + c.y) / 2 } : { x: b.lens.cx + (LENS.cageR + 80), y: b.lens.cy };
    for (let i = 0; i < (LENS.cageTell + 0.1) / DT; i++) { const p = onBeam ? { x: (b.lens.cx + c.x) / 2, y: (b.lens.cy + c.y) / 2 } : spot; pin(w, p.x, p.y); tick(w); }
    assert.equal(hp - w.player.hp, onBeam ? LENS.cageHearts : 0);
  }
});

test("overload: once on layer 3 under a quarter of its hp; only a crystal's shadow is safe", () => {
  for (const hide of [true, false]) {
    const w = bossFloor(), b = untilBoss(w);
    w.enemies = [b];
    b.boss.phaseIndex = 2;
    Object.assign(b.lens, { phase: "idle", t: 0 });
    b.hp = b.maxHp * 0.2; update(w, DT, idle);
    assert.equal(b.lens.phase, "overload");
    const c = w.props.find((q) => q.type === "crystal"), a = Math.atan2(c.y - b.y, c.x - b.x);
    const spot = hide ? { x: c.x + Math.cos(a) * 30, y: c.y + Math.sin(a) * 30 } : { x: c.x + Math.cos(a + Math.PI / 2) * 60, y: c.y + Math.sin(a + Math.PI / 2) * 60 };
    const hp = w.player.hp;
    for (let i = 0; i < (LENS.overloadTell + 0.1) / DT; i++) { pin(w, spot.x, spot.y); b.hp = b.maxHp * 0.2; update(w, DT, idle); }
    assert.equal(inShadow(b, spot, [c]), hide);
    assert.equal(hp - w.player.hp, hide ? 0 : LENS.overloadHearts + BOSS_HIT_EXTRA[2]); // a later layer's hit costs its extra heart
    assert.equal(b.lens.overloadDone, true);
  }
});
