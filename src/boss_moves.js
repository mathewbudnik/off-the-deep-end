import { ARENA } from "./world.js"; // read at call time: world.js imports the bosses, which import this
import * as M from "./dmath.js";

// How a boss picks its next move (boss movesets design §3.2; Hollow Knight's Hornet and Mantis Lords).
//   1. Range rules first: a diver within `close` gets the close move, one beyond `far` the far move, unless it was the last move.
//   2. Otherwise a shuffle bag of the layer's other moves: each comes up once per bag, and never the same move twice in a row.
// st is the boss's own state ({ last, bag }); rng is its seeded rngFor stream, so a day plays the same for everyone,
// while the range rules make the fight answer where the diver stands.
// bagClose: the close move also comes up from the bag (a boss that circles outside `close` would otherwise never use it).
export function pickMove(st, moves, dist, rng, { close = 0, far = Infinity, closeMove = null, farMove = null, bagClose = false } = {}) {
  const ok = (m) => m && moves.includes(m) && m !== st.last;
  let next = dist <= close && ok(closeMove) ? closeMove : dist >= far && ok(farMove) ? farMove : null;
  if (!next) {
    const pool = bagClose ? moves : moves.filter((m) => m !== closeMove);
    st.bag = (st.bag ?? []).filter((m) => pool.includes(m));
    if (!st.bag.length) st.bag = shuffle(pool, rng);
    let i = st.bag.findIndex((m) => m !== st.last);
    if (i < 0) i = 0;
    next = st.bag.splice(i, 1)[0];
  }
  st.last = next;
  return next;
}

function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// Boss pace by layer (boss retune 2026-11-15, Mathew: the first layer stays readable, then the windows shrink hard; after Hades'
// bosses and Hollow Knight's Radiance, whose tells and pauses shorten each phase). Provisional until Mathew plays it.
//   tell: every warning before a hit (a windup, a brace, a marked spot's flight) x this on layers 1, 2, 3; never under TELL_FLOOR
//         unless it started under it (a tracking window, kept in proportion to its tell)
//   gap:  the pause between moves x this, from the layer-1 pause
// Harder pass (Mathew 2026-11-15, second ask): "the windows are too easy to dodge ... the bosses should be hard": a casual player
// should not beat the boss, a gamer should after several tries. Was tell [1, 0.75, 0.55], gap [1, 0.65, 0.4], floor 0.4.
export const LAYER_PACE = Object.freeze({ tell: Object.freeze([1, 0.65, 0.5]), gap: Object.freeze([1, 0.6, 0.35]) }); // layer 1 stays calm (Mathew's first ask)
export const TELL_FLOOR = 0.3;
// The stall clock (world.js e.enrage, 1 -> BOSS_ENRAGE_MAX) also shortens every warning: x enrage^-ENRAGE_TELL, still never under
// TELL_FLOOR, so a boss kited past its grace gets faster to read, not only faster to chase (WoW's berserk timer, Isaac's Boss Rush clock).
export const ENRAGE_TELL = 0.5;
const enrageStep = (e) => Math.round(Math.max(1, e?.enrage ?? 1) * 4) / 4; // quarter steps, so the paced table is rebuilt rarely
const layerOf = (e) => Math.min(2, Math.max(0, e?.boss?.phaseIndex ?? 0));
export const pacedTell = (v, layer, enrage = 1) => { const k = LAYER_PACE.tell[layer] * M.pow(enrage, -ENRAGE_TELL); return v >= TELL_FLOOR ? Math.max(TELL_FLOOR, v * k) : v * k; };
export const pacedGap = (first, layer) => first * LAYER_PACE.gap[Math.min(2, Math.max(0, layer))];
// base (the boss's constants with the day's mutation) with every key in `tells` paced for the boss's layer; cached per layer.
export function paced(e, base, tells) {
  const layer = layerOf(e), enrage = enrageStep(e);
  if (e.paced?.layer === layer && e.paced.base === base && e.paced.enrage === enrage) return e.paced.K;
  const K = { ...base };
  for (const key of tells) if (typeof base[key] === "number") K[key] = pacedTell(base[key], layer, enrage);
  e.paced = { layer, base, enrage, K: Object.freeze(K) };
  return e.paced.K;
}

// Boss shots and marked spots (retune 2026-11-15, Mathew: boss shots were small and often missed a moving diver).
//   r:     a boss shot's hit radius beyond the diver's own (a spitter's is 3); drawn to match
//   speed: x the shot's speed on layers 1, 2, 3
//   lead:  how much of the diver's current swim a shot aims ahead for, over its flight (1 = exactly where it will be)
//         (was 0.5 on layer 1: a diver swimming straight past the first layer's fan was never touched; Mathew 2026-11-19)
export const BOSS_SHOT = Object.freeze({ r: 7, speed: Object.freeze([1, 1.15, 1.3]), lead: Object.freeze([0.85, 1, 1]) });
// Where the diver will be in `secs` s if it keeps swimming as it is (where it is, if it is still), inside the arena.
export function leadPoint(world, secs) {
  const p = world.player, v = p.moving && secs > 0 ? (world.stats?.speed ?? 0) * secs : 0, [fx, fy] = world.moveFacing ?? [0, 0];
  return { x: Math.min(ARENA.w - 10, Math.max(10, p.x + fx * v)), y: Math.min(ARENA.h - 10, Math.max(10, p.y + fy * v)) };
}
// The angle for a boss shot from (x, y) at `speed`, leading the diver by BOSS_SHOT.lead of its flight.
export function aimShot(world, x, y, speed, layer) {
  const p = world.player, flight = M.hypot(p.x - x, p.y - y) / (speed || 1), q = leadPoint(world, flight * BOSS_SHOT.lead[Math.min(2, layer)]);
  return M.atan2(q.y - y, q.x - x);
}
// Marked-spot attacks bracket the diver (Mathew 2026-11-19): one mark where it is, one where its swim takes it by the time the warning
// ends. Standing still and swimming straight are both hit; turning is the answer. -> [now, next] (next is now when the diver is still)
export const bracket = (world, warn) => { const p = world.player; return [{ x: p.x, y: p.y }, leadPoint(world, warn)]; };

// Reading the diver (Mathew 2026-11-19: "the boss should read the player ... even if the player is moving in a straight line, the boss
// could hit the player if they're not trying to juke"). Body attacks (charges, lunges, cleaves, bursts, tentacle lines) aim at where the
// diver will be when the hit lands if it keeps swimming as it is; a diver who turns after the lock slips it (Hollow Knight's Hornet
// leads her lunge; Elden Ring's swings track the roll).
//   lead:  share of the time to impact the aim leads by, per layer
//   delay: the longest extra beat a big swing holds at its peak before it lands, per layer (random, seeded): none on layer 1, so the
//          first layer stays readable; then a reflex dash on the old rhythm is punished (Elden Ring's delayed attacks)
export const READ = Object.freeze({ lead: Object.freeze([1, 1, 1]), delay: Object.freeze([0, 0.35, 0.5]) });
const layerIx = (layer) => Math.min(2, Math.max(0, layer || 0));
// Where the boss expects the diver `secs` s from now.
export const readPoint = (world, secs, layer) => leadPoint(world, secs * READ.lead[layerIx(layer)]);
// The angle from (x, y) to where the boss expects the diver `secs` s from now.
export const readAngle = (world, x, y, secs, layer) => { const q = readPoint(world, secs, layer); return M.atan2(q.y - y, q.x - x); };
// The held beat for a big swing on this layer (draws from rng only where there is one, so layer 1 plays as before).
export const holdFor = (layer, rng) => (READ.delay[layerIx(layer)] > 0 ? rng() * READ.delay[layerIx(layer)] : 0);
