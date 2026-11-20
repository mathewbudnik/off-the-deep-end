// src/endless_boss_attacks.js
// The four Thursday-to-Sunday bosses (movesets design 2026-11-04 §3, slice M7). Each picks its moves with boss_moves.js
// (range rules: its close move within `close`, its far move beyond `far`, else a shuffle bag), and each has one move that
// leaves it open (the punish window: still, and harmless to touch).
// 1. The Dread Maw (Abyssal Angler), Thursday
//    lure  -> (far) its lure draws the diver towards the jaws for `lureTell` s, then it lunges a step and snaps (snapHearts)
//    prowl -> tracks the diver for `prowlTell` s, rushes `prowlLen` along the line (prowlHearts; one more rush per layer), then lies BEACHED for
//             `beached` s: the opening (Hollow Knight's Hornet skids after her lunge)
//    gnash -> (close, new) `bites` bites in a row, each stepping forward and snapping a cone in front (gnashHearts each);
//             Monster Hunter's Deviljho chains bites the same way
// 2. The Pyroclast (Geothermal Furnace), Friday
//    vent    -> (close) a 270° steam blast around it, the 90° behind it safe (ventHearts); then it is OVERHEATED for
//               `overheat` s, its plates open: the opening
//    geysers -> (far) geysers erupt at marked spots around the diver (geyserHearts)
//    magma   -> (new) lobs `globs` magma globs at marked spots; each leaves a lava pool for `poolLife` s that costs
//               poolHearts to step into (once per pool). Hades' Lernie leaves its floor burning the same way
// 3. The Vector (Nanite Queen Matriarch), Saturday
//    artillery -> (far) a fan of acid globs at the diver
//    grid      -> two filament wires either side of it for `gridTime` s (gridHearts to cross); then it REBOOTS for
//                 `reboot` s: the opening
//    nova      -> (close, new) charges for `novaTell` s, then bursts: everything within novaR costs novaHearts.
//                 Monster Hunter's Teostra charges its supernova the same way: get out, or dash through at the end
// 4. The Rime Stalker (Cryo Phantom), Sunday
//    scythe -> (close) steps in and cleaves around it (scytheHearts)
//    spikes -> (far) glacial spikes erupt at marked spots around the diver (spikeHearts; one more spike per layer)
//    blink  -> (new) fades, marks a spot `blinkPast` beyond the diver, reappears there and cleaves a cone back towards
//              the diver (blinkHearts), once per layer in a row; then it is FROZEN for `frozen` s: the opening (Hollow Knight's Soul Master
//              teleports before it strikes)
// Rules (§12.2): no attack for the first 1.5 s; every attack has a tell of at least 0.6 s, then commits; escape lanes stay
// open. A layer break resets the boss to idle. Each boss's constants can be changed by the day's mutation (bosses.js
// MUTATIONS) through tune(e). Random choices come from rngFor(seedKey, "endless_bosses") only.
import { rngFor } from "./rng.js";
import { ARENA, BOSS_ENRAGE_MAX } from "./world.js"; // read at call time: world.js imports this module too
import { BOSS_SHOT, aimShot, bracket, holdFor, pacedGap, paced, pickMove, readAngle, readPoint } from "./boss_moves.js";
import * as M from "./dmath.js";

const DIVER_R = 8;
// Between moves a boss circles at world.js BOSS_STRAFE.range (125), outside every close move's reach, so a diver who stood still was never
// touched by the Vector's nova or grid, the Pyroclast's vent or its marked spots (Mathew 2026-11-09). Now the self-centred moves lurch in
// during their tell and hold still for its last `hold` s (the dodge window: swim out), and marked-spot moves put one mark on the diver.
export const LURCH = Object.freeze({ speed: 170, stop: 10, hold: 0.3 }); // speed beats the diver's 140, so standing still never escapes
const clamp = (v, max, min = 0) => Math.min(max, Math.max(min, v));
const angleGap = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
const gapFor = (layer, top) => pacedGap(top, layer); // the idle gap after a move, shorter each layer (boss_moves.js LAYER_PACE)

export const DREAD_MAW = Object.freeze({
  chase: 1.2, close: 90, far: 220, firstAt: 1.5, gap: [2.0, 0.3, 1.3], // gap: [top, per layer, min]
  // retune 2026-11-15: a kiting diver was out of reach (bot kill rate 87%): a stronger lure, a longer prowl, bites that step in
  lureTell: 0.8, lurePull: 125, lurePullLayer: 30, snapStep: 70, snapTime: 0.5, snapReach: 26, snapHearts: 1,
  prowlTell: 0.7, prowlTime: 0.45, prowlLen: 190, prowlReach: 16, prowlHearts: 1, prowlRepeat: 1, beached: 1.0,
  gnashTell: 0.6, biteTell: 0.45, bites: 3, biteStep: 34, biteReach: 48, biteArc: (Math.PI * 5) / 9, gnashHearts: 1,
});
// Harder pass 2026-11-15 (Mathew: bosses should be hard; boss_skill.mjs had a 0.3 s gamer winning every Pyroclast fight): 3 geysers (2),
// 4 globs (3), pools that last 4 s (3). The Rime Stalker had gone unbeatable once later hits cost an extra heart: scythe 1 heart (2), 2 spikes (3), the blink cleaves 50 (64).
export const PYROCLAST = Object.freeze({
  chase: 1.6, close: 90, far: 220, firstAt: 1.5, gap: [2.2, 0.35, 1.4],
  ventTell: 0.85, ventTime: 0.65, ventReach: 32, safeArc: Math.PI / 2, ventHearts: 2, overheat: 1.0,
  geyserTell: 0.75, geyserTime: 0.65, geysers: 3, geyserR: 22, geyserHearts: 1,
  magmaTell: 0.8, globs: 4, globSpread: 70, poolR: 20, poolLife: 4.0, poolHearts: 1,
});
export const VECTOR = Object.freeze({
  chase: 2.0, close: 90, far: 220, firstAt: 1.4, gap: [2.2, 0.35, 1.4],
  castTime: 0.75, globs: 3, globSpread: 0.26, globSpeed: 165, globSpeedLayer: 20,
  gridTell: 0.65, gridTime: 1.8, wireHalf: 70, wireGap: 20, gridHearts: 1, reboot: 1.0,
  novaTell: 0.9, novaTime: 0.25, novaR: 80, novaHearts: 2,
});
export const RIME_STALKER = Object.freeze({
  chase: 1.2, close: 90, far: 220, firstAt: 1.5, gap: [2.0, 0.3, 1.3],
  // retune 2026-11-15: a kiting diver (about 190 away) was out of every reach: the scythe lunges in, the blink lands closer and cleaves further
  scytheTell: 0.75, scytheStep: 80, scytheTime: 0.6, scytheReach: 36, scytheHearts: 1,
  spikesTell: 0.7, spikesTime: 0.65, spikes: 2, spikeR: 22, spikeHearts: 1,
  blinkTell: 0.75, blinkPast: 30, blinkTime: 0.4, blinkReach: 50, blinkArc: (Math.PI * 2) / 3, blinkHearts: 1, frozen: 1.0,
});
const BASE = { dread_maw: DREAD_MAW, pyroclast: PYROCLAST, vector: VECTOR, rime_stalker: RIME_STALKER };
export const ENDLESS_MOVES = Object.freeze({
  dread_maw: { moves: ["lure", "prowl", "gnash"], closeMove: "gnash", farMove: "lure" },
  pyroclast: { moves: ["vent", "geysers", "magma"], closeMove: "vent", farMove: "geysers" },
  vector: { moves: ["artillery", "grid", "nova"], closeMove: "nova", farMove: "artillery" },
  rime_stalker: { moves: ["scythe", "spikes", "blink"], closeMove: "scythe", farMove: "spikes" },
});

// Moves where the body is the weapon: while one runs, touching the boss costs nothing extra.
const BODY_MOVES = new Set(["lure", "prowl", "gnash", "vent", "nova", "scythe", "blink"]);

// The boss's constants with the day's mutation over it (bosses.js MUTATIONS), kept on the boss.
// Every warning before a hit, shorter each layer (boss_moves.js paced).
const ENDLESS_TELLS = ["lureTell", "prowlTell", "gnashTell", "biteTell", "ventTell", "geyserTell", "magmaTell", "castTime", "gridTell", "novaTell", "scytheTell", "spikesTell", "blinkTell"];
export const endlessTune = (e) => paced(e, (e.tune ??= Object.freeze({ ...BASE[e.boss.strainId], ...e.boss?.mutation?.set })), ENDLESS_TELLS);

function toIdle(e, st, K, layer) {
  Object.assign(st, { phase: "idle", t: gapFor(layer, ...K.gap) });
  e.busy = false; e.contactHearts = undefined;
}
// Spots around the diver: n of them, between lo and hi from it, seeded, inside the arena. The first lands on the diver's spot at the
// cast and, if it is swimming, the second where its swim takes it by the time they go off (boss_moves.js bracket): standing still and
// swimming straight are both hit, so the answer is to turn. The rng draws are the same either way.
function spotsAround([now, next], n, lo, hi, rng) {
  const swim = M.hypot(next.x - now.x, next.y - now.y) > 4;
  return Array.from({ length: n }, (_, i) => {
    const a = (i * Math.PI * 2) / n + rng() * 0.5, d = i === 0 ? (rng(), 0) : lo + rng() * (hi - lo);
    const at = i === 1 && swim ? next : { x: now.x + M.cos(a) * d, y: now.y + M.sin(a) * d };
    return { x: clamp(at.x, ARENA.w - 20, 20), y: clamp(at.y, ARENA.h - 20, 20), hit: false };
  });
}
// The Vector's two wires, crossing where the diver will be as they go live. A swimming diver gets one along its path (stay on course and
// it runs you along it) and one across; a still one gets the old ±45° cross on its spot.
function gridWires(world, e, K, layer) {
  const p = world.player, q = readPoint(world, K.gridTell, layer), swim = M.hypot(q.x - p.x, q.y - p.y) > 4;
  const a0 = swim ? M.atan2(q.y - p.y, q.x - p.x) : M.atan2(p.y - e.y, p.x - e.x) + Math.PI / 4;
  return [0, Math.PI / 2].map((turn) => { const a = a0 + turn, cx = M.cos(a) * K.wireHalf, cy = M.sin(a) * K.wireHalf; return { x1: q.x - cx, y1: q.y - cy, x2: q.x + cx, y2: q.y + cy, hit: false }; });
}
// The phases that hold a held beat at their peak (boss_moves.js READ.delay), and the moves that roll one when they start.
const HELD = new Set(["dread_maw:tell", "dread_maw:prowl_tell", "pyroclast:tell", "vector:nova_tell", "rime_stalker:tell", "rime_stalker:blink_tell"]);
const HOLDS = new Set(["lure", "prowl", "vent", "nova", "scythe", "blink"]);
const HOLD_AT = LURCH.hold + 0.02; // where a held tell waits: still tracking, a beat before the lock

// During a self-centred move's tell: close on p, where the boss expects the diver when it strikes (stopping LURCH.stop short of
// touching), except for the tell's last LURCH.hold s. Swimming straight runs you into it; turning in the hold slips it.
function lurch(e, p, st, dt) {
  if (st.t <= LURCH.hold) return;
  const d = M.hypot(p.x - e.x, p.y - e.y), room = d - (e.radius + DIVER_R + LURCH.stop);
  if (room <= 0) return;
  const len = Math.min(room, LURCH.speed * dt);
  e.x = clamp(e.x + ((p.x - e.x) / d) * len, ARENA.w - e.radius, e.radius);
  e.y = clamp(e.y + ((p.y - e.y) / d) * len, ARENA.h - e.radius, e.radius);
}

// Where the Rime Stalker reappears: blinkPast beyond where it expects the diver as the blink lands.
function blinkMark(world, e, K, layer) {
  const q = readPoint(world, K.blinkTell, layer), d = M.hypot(q.x - e.x, q.y - e.y) || 1;
  return { bx: clamp(q.x + ((q.x - e.x) / d) * K.blinkPast, ARENA.w - e.radius, e.radius), by: clamp(q.y + ((q.y - e.y) / d) * K.blinkPast, ARENA.h - e.radius, e.radius) };
}

// Starts one of the boss's moves (pickMove's choice; tests call it directly).
export function startEndlessMove(world, e, move) {
  const strain = e.boss.strainId, st = e[strain], K = endlessTune(e), p = world.player, rng = world.endlessBossRng, layer = e.boss.phaseIndex || 0;
  const d = M.hypot(p.x - e.x, p.y - e.y) || 1, aimX = (p.x - e.x) / d, aimY = (p.y - e.y) / d, aim = M.atan2(aimY, aimX);
  e.busy = true;
  if (BODY_MOVES.has(move)) e.contactHearts = 0; // the move's own hit stands in for touching it, as the Warden's charge does
  Object.assign(st, { move, hit: false, aimX, aimY, then: null, held: false, hold: HOLDS.has(move) ? holdFor(layer, rng) : 0 });
  if (strain === "dread_maw") {
    if (move === "lure") Object.assign(st, { phase: "tell", t: K.lureTell });
    else if (move === "prowl") Object.assign(st, { phase: "prowl_tell", t: K.prowlTell, left: K.prowlRepeat + layer }); // one more rush each layer (retune 2026-11-15)
    else Object.assign(st, { phase: "gnash", t: K.gnashTell, bitesLeft: K.bites });
  } else if (strain === "pyroclast") {
    st.blastAngle = aim;
    if (move === "vent") Object.assign(st, { phase: "tell", t: K.ventTell });
    else if (move === "geysers") Object.assign(st, { phase: "geyser_tell", t: K.geyserTell, geysers: spotsAround(bracket(world, K.geyserTell), K.geysers, 30, 85, rng) });
    else Object.assign(st, { phase: "magma_tell", t: K.magmaTell, globs: spotsAround(bracket(world, K.magmaTell), K.globs, 40, K.globSpread, rng) });
  } else if (strain === "vector") {
    if (move === "artillery") {
      Object.assign(st, { phase: "cast", t: K.castTime });
      const count = K.globs + layer, speed = (K.globSpeed + layer * K.globSpeedLayer) * BOSS_SHOT.speed[Math.min(2, layer)], led = aimShot(world, e.x, e.y, speed, layer);
      for (let i = 0; i < count; i++) {
        const a = led + (i - (count - 1) / 2) * K.globSpread;
        world.enemyShots.push({ x: e.x, y: e.y, vx: M.cos(a) * speed, vy: M.sin(a) * speed, dmg: 1, colour: "#C06BFF", life: 3.5, acid: true, r: BOSS_SHOT.r });
      }
    } else if (move === "grid") Object.assign(st, { phase: "grid_tell", t: K.gridTell, wires: gridWires(world, e, K, layer) });
    else Object.assign(st, { phase: "nova_tell", t: K.novaTell });
  } else {
    st.slashAngle = aim;
    if (move === "scythe") Object.assign(st, { phase: "tell", t: K.scytheTell });
    else if (move === "spikes") Object.assign(st, { phase: "spikes_tell", t: K.spikesTell, spikes: spotsAround(bracket(world, K.spikesTell), K.spikes + layer, 28, 60, rng) }); // one more spike each layer
    else Object.assign(st, { phase: "blink_tell", t: K.blinkTell, left: Math.min(3, 2 + layer), ...blinkMark(world, e, K, layer) }); // faded: harmless while it blinks; blink, cleave, blink again (2, 3, 3 blinks)
  }
}

export function tickEndlessBosses(world, dt, { hurt }) {
  const e = world.enemies.find((q) => q.type === "boss" && q.boss && !q.boss.dead);
  if (!e || !BASE[e.boss.strainId]) return;
  const strain = e.boss.strainId, K = endlessTune(e), layer = e.boss.phaseIndex || 0, p = world.player;
  world.endlessBossRng ??= rngFor(world.day.seedKey, "endless_bosses");
  const st = (e[strain] ??= { phase: "idle", t: K.firstAt });
  e.chaseMult = K.chase;
  const dist = M.hypot(p.x - e.x, p.y - e.y);
  if (strain === "pyroclast") tickPools(world, st, K, p, hurt);
  if (st.phase === "idle") {
    st.t -= dt * (e.enrage ?? 1);
    if (st.t > 0) return;
    const m = ENDLESS_MOVES[strain];
    startEndlessMove(world, e, pickMove(st, m.moves, dist, world.endlessBossRng, { close: K.close, far: K.far, closeMove: m.closeMove, farMove: m.farMove, bagClose: true }));
    return;
  }
  st.t -= dt;
  // The held beat: a big swing's tell stops just short of its lock for st.hold s, still tracking the diver, then locks and lands as
  // usual. Waiting it out and turning in the lock still works; a dash on the old rhythm, or a turn too early, is read. A raging boss never waits.
  if (st.hold > 0 && st.t <= HOLD_AT && HELD.has(strain + ":" + st.phase) && !(e.enrage >= BOSS_ENRAGE_MAX)) { st.hold -= dt; st.t = HOLD_AT; st.held = st.hold > 0; }
  else st.held = false;
  const open = (phase, t) => { Object.assign(st, { phase, t }); e.contactHearts = 0; }; // the punish window: still and harmless
  const near = (reach) => dist <= e.radius + DIVER_R + reach;
  const hitOnce = (hearts, from = e) => { if (!st.hit) { st.hit = true; hurt(world, hearts, { x: from.x, y: from.y }); } };
  const step = (len, angle) => { e.x = clamp(e.x + M.cos(angle) * len, ARENA.w - e.radius, e.radius); e.y = clamp(e.y + M.sin(angle) * len, ARENA.h - e.radius, e.radius); };
  const inCone = (angle, arc, reach) => near(reach) && angleGap(M.atan2(p.y - e.y, p.x - e.x), angle) <= arc / 2;
  switch (strain + ":" + st.phase) {
    // The Dread Maw
    case "dread_maw:tell": { // the lure: pulled towards the jaws
      const pull = (K.lurePull + layer * K.lurePullLayer) * dt;
      p.x = clamp(p.x - st.aimX * pull, ARENA.w - 10, 10); p.y = clamp(p.y - st.aimY * pull, ARENA.h - 10, 10);
      if (st.t <= 0) { Object.assign(st, { phase: "snap", t: K.snapTime }); step(K.snapStep, readAngle(world, e.x, e.y, K.snapTime * 0.5, layer)); } // snaps where the diver is going
      return;
    }
    case "dread_maw:snap":
      if (near(K.snapReach)) hitOnce(K.snapHearts);
      if (st.t <= 0) toIdle(e, st, K, layer);
      return;
    case "dread_maw:prowl_tell": {
      // Aims at where the diver will be mid-rush, then locks for the last LURCH.hold s: turn then. A fully enraged Maw never locks (the
      // stall backstop, world.js BOSS_ENRAGE_MAX): with the lock a reading bot dodged every rush and held an endless floor forever.
      if (st.t > LURCH.hold || e.enrage >= BOSS_ENRAGE_MAX) {
        const q = readPoint(world, st.t + K.prowlTime * 0.5, layer), d = M.hypot(q.x - e.x, q.y - e.y) || 1;
        st.aimX = (q.x - e.x) / d; st.aimY = (q.y - e.y) / d;
      }
      if (st.t <= 0) Object.assign(st, { phase: "prowl_rush", t: K.prowlTime, hit: false, rushStartX: e.x, rushStartY: e.y,
        rushEndX: clamp(e.x + st.aimX * K.prowlLen, ARENA.w - e.radius, e.radius), rushEndY: clamp(e.y + st.aimY * K.prowlLen, ARENA.h - e.radius, e.radius) });
      return;
    }
    case "dread_maw:prowl_rush": {
      const k = 1 - Math.max(0, st.t / K.prowlTime);
      e.x = st.rushStartX + (st.rushEndX - st.rushStartX) * k; e.y = st.rushStartY + (st.rushEndY - st.rushStartY) * k;
      if (near(K.prowlReach)) hitOnce(K.prowlHearts);
      if (st.t > 0) return;
      if (st.left > 1) Object.assign(st, { phase: "prowl_tell", t: K.prowlTell, left: st.left - 1, hold: holdFor(layer, world.endlessBossRng) });
      else Object.assign(st, { phase: "gnash", t: K.biteTell, bitesLeft: 1, then: "beached" }); // the combo's tail: a bite where the diver dodged to, then it beaches
      return;
    }
    case "dread_maw:beached":
      if (st.t <= 0) toIdle(e, st, K, layer);
      return;
    case "dread_maw:gnash": { // a bite each time the clock runs out: step in, snap the cone in front
      if (st.t > 0) return;
      const a = readAngle(world, e.x, e.y, 0.15, layer);
      st.biteAngle = a; step(Math.min(K.biteStep, Math.max(0, dist - e.radius - DIVER_R)), a); // steps in, never through the diver
      if (inCone(a, K.biteArc, K.biteReach)) hurt(world, K.gnashHearts, { x: e.x, y: e.y });
      st.bitesLeft--;
      if (st.bitesLeft > 0) st.t = K.biteTell; else if (st.then === "beached") open("beached", K.beached); else toIdle(e, st, K, layer);
      return;
    }
    // The Pyroclast
    case "pyroclast:tell": {
      const q = readPoint(world, st.t + K.ventTime * 0.3, layer);
      lurch(e, q, st, dt);
      if (st.t > LURCH.hold) st.blastAngle = M.atan2(q.y - e.y, q.x - e.x); // the safe rear faces away from where it expected the diver as it locked
      if (st.t <= 0) Object.assign(st, { phase: "vent", t: K.ventTime });
      return;
    }
    case "pyroclast:vent": {
      const rear = angleGap(M.atan2(p.y - e.y, p.x - e.x), st.blastAngle + Math.PI) < K.safeArc / 2; // the escape: behind it
      if (!rear && near(K.ventReach)) hitOnce(K.ventHearts);
      if (st.t <= 0) { // the combo: geysers bracket the way the diver left the steam, and only then do its plates open
        Object.assign(st, { phase: "geyser_tell", t: K.geyserTell, geysers: spotsAround(bracket(world, K.geyserTell), K.geysers, 30, 85, world.endlessBossRng), then: "overheated" });
        e.contactHearts = undefined;
      }
      return;
    }
    case "pyroclast:overheated":
      if (st.t <= 0) toIdle(e, st, K, layer);
      return;
    case "pyroclast:geyser_tell":
      if (st.t <= 0) Object.assign(st, { phase: "geyser_erupt", t: K.geyserTime });
      return;
    case "pyroclast:geyser_erupt":
      for (const g of st.geysers) if (!g.hit && M.hypot(p.x - g.x, p.y - g.y) <= K.geyserR + DIVER_R) { g.hit = true; hurt(world, K.geyserHearts, { x: g.x, y: g.y }); }
      if (st.t <= 0) { st.geysers = []; if (st.then === "overheated") open("overheated", K.overheat); else toIdle(e, st, K, layer); }
      return;
    case "pyroclast:magma_tell": // the globs land: each mark becomes a pool
      if (st.t > 0) return;
      st.pools = [...(st.pools ?? []), ...st.globs.map((g) => ({ x: g.x, y: g.y, until: world.t + K.poolLife, hit: false }))];
      st.globs = [];
      toIdle(e, st, K, layer);
      return;
    // The Vector
    case "vector:cast":
      if (st.t <= 0) toIdle(e, st, K, layer);
      return;
    case "vector:grid_tell":
      if (st.t <= 0) Object.assign(st, { phase: "grid_active", t: K.gridTime });
      return;
    case "vector:grid_active":
      for (const w of st.wires) {
        if (w.hit) continue;
        const dx = w.x2 - w.x1, dy = w.y2 - w.y1, len = M.hypot(dx, dy) || 1, nx = dx / len, ny = dy / len;
        const rx = p.x - w.x1, ry = p.y - w.y1, along = rx * nx + ry * ny;
        if (along >= 0 && along <= len && Math.abs(rx * -ny + ry * nx) <= DIVER_R + 4) { w.hit = true; hurt(world, K.gridHearts, { x: p.x, y: p.y }); }
      }
      if (st.t <= 0) { st.wires = []; open("reboot", K.reboot); }
      return;
    case "vector:reboot":
      if (st.t <= 0) toIdle(e, st, K, layer);
      return;
    case "vector:nova_tell":
      lurch(e, readPoint(world, st.t, layer), st, dt);
      if (st.t <= 0) Object.assign(st, { phase: "nova", t: K.novaTime });
      return;
    case "vector:nova":
      if (dist <= K.novaR + DIVER_R) hitOnce(K.novaHearts);
      if (st.t <= 0) { Object.assign(st, { phase: "grid_tell", t: K.gridTell, wires: gridWires(world, e, K, layer) }); e.contactHearts = undefined; } // the combo: wires across the escape, then it reboots
      return;
    // The Rime Stalker
    case "rime_stalker:tell": {
      const q = readPoint(world, st.t + K.scytheTime * 0.3, layer);
      lurch(e, q, st, dt);
      if (st.t > LURCH.hold) st.slashAngle = M.atan2(q.y - e.y, q.x - e.x);
      if (st.t <= 0) { Object.assign(st, { phase: "slash", t: K.scytheTime }); step(K.scytheStep, st.slashAngle); }
      return;
    }
    case "rime_stalker:slash":
      if (near(K.scytheReach)) hitOnce(K.scytheHearts);
      if (st.t <= 0) toIdle(e, st, K, layer);
      return;
    case "rime_stalker:spikes_tell":
      if (st.t <= 0) Object.assign(st, { phase: "spikes_erupt", t: K.spikesTime });
      return;
    case "rime_stalker:spikes_erupt":
      for (const s of st.spikes) if (!s.hit && M.hypot(p.x - s.x, p.y - s.y) <= K.spikeR + DIVER_R) { s.hit = true; hurt(world, K.spikeHearts, { x: s.x, y: s.y }); }
      if (st.t <= 0) { st.spikes = []; toIdle(e, st, K, layer); }
      return;
    case "rime_stalker:blink_tell": // faded: harmless and still while the mark shows where it will be
      if (st.t > 0) return;
      e.x = st.bx; e.y = st.by;
      st.slashAngle = readAngle(world, e.x, e.y, K.blinkTime * 0.5, layer);
      Object.assign(st, { phase: "blink_slash", t: K.blinkTime });
      return;
    case "rime_stalker:blink_slash":
      if (inCone(st.slashAngle, K.blinkArc, K.blinkReach)) hitOnce(K.blinkHearts);
      if (st.t > 0) return;
      if ((st.left ?? 1) > 1) // the chain (2, 3, 3 blinks by layer): a fresh mark beyond where the diver is going, then the next cleave
        Object.assign(st, { phase: "blink_tell", t: K.blinkTell, left: st.left - 1, hit: false, hold: holdFor(layer, world.endlessBossRng), ...blinkMark(world, e, K, layer) });
      else open("frozen", K.frozen);
      return;
    case "rime_stalker:frozen":
      if (st.t <= 0) toIdle(e, st, K, layer);
  }
}

// The Pyroclast's lava pools: each costs poolHearts once to step into, and goes after poolLife s.
function tickPools(world, st, K, p, hurt) {
  if (!st.pools?.length) return;
  st.pools = st.pools.filter((q) => q.until > world.t);
  for (const q of st.pools) if (!q.hit && M.hypot(p.x - q.x, p.y - q.y) <= K.poolR + DIVER_R) { q.hit = true; hurt(world, K.poolHearts, { x: q.x, y: q.y }); }
}

// A layer break: the boss stops what it was doing and waits 1 s. Lava pools stay.
export function cancelEndlessBosses(world) {
  const e = world.enemies.find((q) => q.type === "boss");
  if (!e) return;
  for (const strain of Object.keys(BASE)) if (e[strain]) Object.assign(e[strain], { phase: "idle", t: 1.0, geysers: [], wires: [], spikes: [], globs: [], then: null, hold: 0, held: false });
  e.busy = false; e.contactHearts = undefined;
}
