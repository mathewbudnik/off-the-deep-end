// The Warden (design 2026-11-01 §12.3, slice B3; movesets design 2026-11-04 §4, slice M3): the Sentinel days' boss.
// A riot-armoured jailer: it charges, it punishes hugging and kiting alike, and every charge that ends leaves it open.
// Moves per layer (wardenMoves), picked by boss_moves.js: range rules (bash close, toss far), else a shuffle bag.
//   charge   -> brace: holds still behind a lane as wide as itself that tracks the diver for `track` s, then locks;
//               charge: runs the lane to its end (chargeHearts to touch); stunned: still and harmless for `stun` s, the opening
//   ricochet -> (layer 2+) a charge to the wall that bounces once along a second lane, both shown from the brace on
//   triple   -> (layer 3) three charges in a row on short braces, re-aimed each time; stunned after the third
//   bash     -> (close) winds up facing the diver, then swipes a bashArc cone bashReach past its body (bashHearts), then recovers
//   toss     -> (far) throws `plates` armour plates at and around the diver; each landing spot is marked, costs plateHearts
//               to stand in, and leaves a plate (a prop: solid, cover, breakable) for plateLife s. A charge into a plate
//               shatters it and stuns the Warden for plateStun s: hide behind one
//   pound    -> (layer 2+) a windup, then a shockwave ring grows to ringMax; the front costs poundHearts once, except inside its gap
//   lockdown -> (once, layer 3 under lockdownAt of its hp) three pounds in a row, the gap turning lockdownTurn each time
// The boss keeps its state in e.warden; e.busy keeps world.js's chase off it, e.contactHearts overrides its touch.
// Random choices come from rngFor(seedKey, "warden") only.
import { rngFor } from "./rng.js";
import { ARENA, hitProp } from "./world.js"; // read at call time: world.js imports this module too
import { bracket, holdFor, pacedGap, paced, pickMove, readPoint } from "./boss_moves.js";
import { PROP_DEFS } from "./props.js";
import * as M from "./dmath.js";

export const WARDEN = Object.freeze({
  gap: [1.8, 1.4, 1.0], firstAt: 1.2, afterBreak: 0.9,
  brace: 0.85, track: 0.35, chargeSpeed: 520, chargeLen: 260, chargeHearts: 3, stun: 1.1,
  poundWindup: 0.7, ringTime: 0.6, ringMax: 190, ringBand: 14, gapArc: (Math.PI * 2) / 3, poundHearts: 2, // retune 2026-11-15: a 120° gap (was 60°), so the shorter windup on layers 2-3 still leaves a way out
  chase: 1.8, // its chase speed between attacks, x the boss's own: it presses (2.2 before the balance pass: with short moves it ran the diver down)
  close: 100, far: 210, // range rules, centre to centre
  bashWindup: 0.6, bashLock: 0.45, bashArc: (Math.PI * 2) / 3, bashReach: 55, bashHearts: 1, bashRecover: 0.5,
  tossWindup: 0.6, tossFlight: 0.7, plates: 3, plateSpread: 70, plateLanding: 16, plateHearts: 1, plateLife: 8, plateStun: 1.8,
  wallLen: 400, bounceLen: 220, // ricochet: the first lane runs to the wall (at most wallLen), the second bounceLen
  comboBrace: 0.55, comboTrack: 0.25, comboCharges: 3,
  lockdownAt: 0.25, lockdownPounds: 3, lockdownTurn: (Math.PI * 2) / 3,
});
const DIVER_R = 8;
// WARDEN with the day's mutation over it (bosses.js MUTATIONS), kept on the boss: chargeRepeat runs every charge and ricochet
// that many times, pounds rings every pound that many times.
// Its warnings shorten each layer (boss_moves.js paced).
const WARDEN_TELLS = ["brace", "track", "poundWindup", "bashWindup", "bashLock", "tossWindup", "tossFlight", "comboBrace", "comboTrack"];
export const wardenTune = (e) => paced(e, (e.tune ??= Object.freeze({ ...WARDEN, chargeRepeat: 1, pounds: 1, ...e.boss?.mutation?.set })), WARDEN_TELLS);
export const wardenMoves = (layer) => (layer === 0 ? ["charge", "bash", "toss"] : layer === 1 ? ["ricochet", "pound", "bash", "toss"] : ["triple", "pound", "bash", "toss"]);

const angleGap = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
const inside = (v, r, max) => Math.min(max - r, Math.max(r, v));

// The lanes a brace shows, from where the Warden stands along (dx, dy): { ex, ey } and, for a ricochet, the bounce { bx, by }.
export function wardenLanes(e, w) {
  const r = e.radius;
  if (w.kind !== "ricochet") return { ex: inside(e.x + w.dx * WARDEN.chargeLen, r, ARENA.w), ey: inside(e.y + w.dy * WARDEN.chargeLen, r, ARENA.h) };
  const tx = w.dx > 0 ? (ARENA.w - r - e.x) / w.dx : w.dx < 0 ? (r - e.x) / w.dx : Infinity;
  const ty = w.dy > 0 ? (ARENA.h - r - e.y) / w.dy : w.dy < 0 ? (r - e.y) / w.dy : Infinity;
  const t = Math.max(0, Math.min(tx, ty, WARDEN.wallLen)), ex = e.x + w.dx * t, ey = e.y + w.dy * t;
  const bdx = tx <= ty ? -w.dx : w.dx, bdy = tx <= ty ? w.dy : -w.dy; // reflect off the wall it meets
  return { ex, ey, bx: inside(ex + bdx * WARDEN.bounceLen, r, ARENA.w), by: inside(ey + bdy * WARDEN.bounceLen, r, ARENA.h) };
}

// Where a toss lands: the diver's spot, where its swim takes it by the landing (boss_moves.js bracket) if it is swimming, and the rest
// plateSpread around its spot at seeded angles, inside the arena.
function tossSpots([p, next], rng, plates) {
  const out = [{ x: p.x, y: p.y }], a0 = rng() * Math.PI * 2, swim = M.hypot(next.x - p.x, next.y - p.y) > 4;
  for (let i = 1; i < plates; i++) {
    const a = a0 + (i * Math.PI * 2) / (plates - 1), at = i === 1 && swim ? next : { x: p.x + M.cos(a) * WARDEN.plateSpread, y: p.y + M.sin(a) * WARDEN.plateSpread };
    out.push({ x: inside(at.x, 20, ARENA.w), y: inside(at.y, 20, ARENA.h) });
  }
  return out;
}
// The held beat (boss_moves.js READ.delay): once the clock reaches `at` (just before the lock), it stops there for w.hold s, still
// aiming, then locks and swings as usual. -> true while held
function held(w, dt, at) {
  if (!(w.hold > 0) || w.t < at) return (w.held = false);
  w.hold -= dt; w.t = at;
  return (w.held = true);
}

function toIdle(e, w, layer) {
  Object.assign(w, { phase: "idle", t: pacedGap(WARDEN.gap[0], layer) * Math.max(0.5, 1 / (e.enrage ?? 1)) });
  e.busy = false; e.contactHearts = undefined;
}
function toBrace(w, kind, left = 1, hold = 0) { Object.assign(w, { phase: "brace", kind, left, t: 0, locked: false, bounced: false, hold }); }
function toStunned(e, w, t = WARDEN.stun) { Object.assign(w, { phase: "stunned", t: 0, stunFor: t }); e.contactHearts = 0; }

// Called by world.js each fight frame, before contact damage; hurt(world, hearts, from) is world.js's own.
export function tickWarden(world, dt, { hurt }) {
  const e = world.enemies.find((q) => q.type === "boss" && q.boss && !q.boss.dead);
  if (!e || e.boss.strainId !== "sentinel") return;
  const K = wardenTune(e);
  const w = (e.warden ??= { phase: "idle", t: K.firstAt, dx: 0, dy: 1, locked: false, plateN: 0 });
  e.chaseMult = K.chase;
  world.wardenRng ??= rngFor(world.day.seedKey, "warden");
  if (world.props.some((q) => q.type === "plate" && q.until <= world.t)) world.props = world.props.filter((q) => q.type !== "plate" || q.until > world.t);
  const p = world.player, layer = e.boss.phaseIndex, dist = M.hypot(p.x - e.x, p.y - e.y);
  // Aims at where it expects the diver `secs` s from now (boss_moves.js readPoint): a straight swim runs into it, a turn after the lock slips it
  const aim = (secs = 0) => { const q = readPoint(world, secs, layer), d = M.hypot(q.x - e.x, q.y - e.y) || 1; w.dx = (q.x - e.x) / d; w.dy = (q.y - e.y) / d; };
  const rush = () => Math.min(dist, K.chargeLen) / K.chargeSpeed; // how long the charge takes to reach the diver
  switch (w.phase) {
    case "idle": {
      w.t -= dt;
      if (w.t > 0) return;
      e.busy = true;
      if (layer === 2 && !w.lockdownDone && e.hp <= e.maxHp * K.lockdownAt) { // the desperation move, once
        w.lockdownDone = true;
        Object.assign(w, { phase: "pound", t: 0, hit: false, pounds: K.lockdownPounds, gapAngle: world.wardenRng() * Math.PI * 2 });
        return;
      }
      const next = pickMove(w, wardenMoves(layer), dist, world.wardenRng, { close: K.close, far: K.far, closeMove: "bash", farMove: "toss" });
      if (next === "charge" || next === "ricochet") { toBrace(w, next, K.chargeRepeat, holdFor(layer, world.wardenRng)); aim(K.brace + rush()); }
      else if (next === "triple") { toBrace(w, "triple", K.comboCharges); aim(K.comboBrace + rush()); }
      else if (next === "pound") Object.assign(w, { phase: "pound", t: 0, hit: false, pounds: K.pounds, gapAngle: world.wardenRng() * Math.PI * 2 });
      else if (next === "bash") { Object.assign(w, { phase: "bash", t: 0, hit: false, hold: holdFor(layer, world.wardenRng) }); aim(K.bashWindup); }
      else Object.assign(w, { phase: "toss", t: 0, spots: tossSpots(bracket(world, K.tossWindup + K.tossFlight), world.wardenRng, K.plates), landed: false });
      return;
    }
    case "brace": {
      const combo = w.kind === "triple", track = combo ? K.comboTrack : K.track, brace = combo ? K.comboBrace : K.brace;
      if (!held(w, dt, track - 0.02)) w.t += dt;
      if (w.t < track) aim(brace - w.t + rush()); else w.locked = true;
      Object.assign(w, wardenLanes(e, w));
      if (w.t < brace) return;
      Object.assign(w, { phase: "charge", t: 0 });
      e.contactHearts = K.chargeHearts;
      return;
    }
    case "charge": {
      const left = M.hypot(w.ex - e.x, w.ey - e.y), step = K.chargeSpeed * dt;
      const plate = world.props.find((q) => q.type === "plate" && M.hypot(q.x - e.x, q.y - e.y) <= e.radius + q.r);
      if (plate) { hitProp(world, plate, 99); toStunned(e, w, K.plateStun); return; } // it ran into cover: the long opening
      if (left > step) { e.x += ((w.ex - e.x) / left) * step; e.y += ((w.ey - e.y) / left) * step; return; }
      e.x = w.ex; e.y = w.ey;
      if (w.kind === "ricochet" && !w.bounced) { Object.assign(w, { bounced: true, ex: w.bx, ey: w.by }); return; }
      if (w.left > 1) { toBrace(w, w.kind, w.left - 1); aim(K.comboBrace + rush()); e.contactHearts = undefined; return; }
      toStunned(e, w);
      return;
    }
    case "stunned": {
      w.t += dt;
      if (w.t >= (w.stunFor ?? K.stun)) toIdle(e, w, layer);
      return;
    }
    case "bash": {
      if (!w.hit && held(w, dt, K.bashLock - 0.02)) { aim(K.bashWindup - w.t); return; }
      w.t += dt;
      if (w.t < K.bashLock) aim(K.bashWindup - w.t);
      if (w.t >= K.bashWindup && !w.hit) {
        w.hit = true;
        const inArc = angleGap(M.atan2(p.y - e.y, p.x - e.x), M.atan2(w.dy, w.dx)) <= K.bashArc / 2;
        if (inArc && dist <= e.radius + K.bashReach + DIVER_R) hurt(world, K.bashHearts, { x: e.x, y: e.y });
      }
      if (w.t >= K.bashWindup + K.bashRecover) toIdle(e, w, layer);
      return;
    }
    case "toss": {
      w.t += dt;
      if (w.landed || w.t < K.tossWindup + K.tossFlight) return;
      w.landed = true;
      if (w.spots.some((s) => M.hypot(p.x - s.x, p.y - s.y) <= K.plateLanding + DIVER_R)) hurt(world, K.plateHearts, { x: e.x, y: e.y });
      for (const s of w.spots) world.props.push({ type: "plate", x: s.x, y: s.y, id: `plate${w.plateN++}`, hp: PROP_DEFS.plate.hp, r: PROP_DEFS.plate.r, hitT: -Infinity, until: world.t + K.plateLife });
      toIdle(e, w, layer);
      return;
    }
    case "pound": {
      w.t += dt;
      const ring = w.t - K.poundWindup;
      if (ring >= 0 && !w.hit) {
        const r = (ring / K.ringTime) * K.ringMax, d = M.hypot(p.x - e.x, p.y - e.y);
        const inGap = angleGap(M.atan2(p.y - e.y, p.x - e.x), w.gapAngle) <= K.gapArc / 2;
        if (!inGap && Math.abs(d - r) <= K.ringBand / 2 + DIVER_R) { w.hit = true; hurt(world, K.poundHearts, { x: e.x, y: e.y }); }
      }
      if (ring < K.ringTime) return;
      if ((w.pounds ?? 1) > 1) Object.assign(w, { t: 0, hit: false, pounds: w.pounds - 1, gapAngle: w.gapAngle + K.lockdownTurn });
      else toIdle(e, w, layer);
    }
  }
}

// A layer break: whatever the Warden was doing stops, and it waits a 1 s reset before its next attack. Its plates stay.
export function cancelWarden(world) {
  const e = world.enemies.find((q) => q.type === "boss" && q.warden);
  if (!e) return;
  Object.assign(e.warden, { phase: "idle", t: WARDEN.afterBreak, pounds: 1, left: 1 });
  e.busy = false; e.contactHearts = undefined;
}
