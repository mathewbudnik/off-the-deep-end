// Chaos events (the file keeps its challenges name): at most one seeded timed event per regular floor (floors 2-5), floor 1 none,
// and one per regular endless tier (endlessChallenges).
// challengeSchedule(seedKey) -> Spec[][], index i = tier i+1 (tiers 1-5). Spec = { tier, type, at, reward: "pick" | "heal" | "levelUp", ...params }.
// An event starts no earlier than OPEN_SECONDS and must end by BUILD_END (EVENT_MAX is each type's max duration, at most 12 s), so it never runs into the surge.
// world.js starts it behind a 0.5 s event card (a cue, not fight time). At runtime world.js postpones a due event until EVENT_GAP s after the active one ends.
// Runtime: world.challenge = null | { ...spec, status: "active" | "won" | "failed", progress, t, startT, endT, dashes0 }.
// A finished event stays as a record until the tier ends. Winning pays its reward: heal +1 heart, levelUp +1 on a seeded owned augment below L3,
// pick sets world.eventPickDue (world.js opens the "BONUS PICK" reel after the frame's tier-end check, like a pod).
// world.events.challenge holds only the latest change { type, status: "start" | "won" | "failed", reward }; main.js drains it.
// hunt: a marked enemy (c.markedId) spawns at the seeded edge/along (nothing drawn from spawnRng), flees, and must die within HUNT_ESCAPE s or it escapes unpaid.
// collector: c.canisters [{x,y,taken}] are touched within 20 units; c.fadeT counts CANISTER_FADE s down.
// keepAway: world.vip drone starts at the first waypoint and swims to the subject (holding VIP_FOLLOW away); an enemy touch costs one of VIP_HP
// hits (then VIP_SAFE s of grace) and knocks the enemy clear; losing the last hit fails; surviving VIP_HOLD s wins.
// elite: one runner or swarmer (c.eliteId) with elite: true, hp x hpMult, radius x1.4, damage x1.5 spawns at the seeded edge/along; killing it within 12 s wins.
// vent: c.vent {x,y,r,dir} placed from rngFor(seedKey, "vent"+tier) inside the view-sized box around the player at start; for 8 s world.js slows (x0.6) and pushes (40 u/s)
//   the player inside it. It drifts after the player (chase u/s); c.inVent seconds inside reaching limit fails it, else it wins at 8 s (reward heal). It never damages.
// finish removes the marked enemy, canisters and drone, and a failed elite (the vent zone just stops mattering).
import { rngFor } from "./rng.js";
import { BUILD_END, FINAL_TIER, OPEN_SECONDS, isBossTier } from "./waves.js";
import { ARENA, VIEW, clearOfWalls, healPlayer, hurtPlayer, setWalls, spawnEnemy, takePick } from "./world.js";
import { applyDamage } from "./combat.js";
import * as M from "./dmath.js";

export const CHALLENGE_TYPES = ["holdZone", "noDash", "untouched", "hunt", "frenzy", "collector", "closeCall", "keepAway", "elite", "vent", "gas", "bulkhead"];
// Labels are caps of at most 3 words; goal is the event card's and tracker's line (caps, 5 words or fewer).
export const CHALLENGE_DEFS = {
  holdZone: { label: "HOLD ZONE", goal: "STAND IN THE ZONE", r: 45, hold: 7 },
  noDash: { label: "NO DASH", goal: "DON'T DASH" },
  untouched: { label: "UNTOUCHED", goal: "DON'T GET HIT", hold: 8 },
  hunt: { label: "HUNT IT", goal: "KILL THE MARKED ONE" },
  frenzy: { label: "FRENZY", goal: "KILL 12 FAST", kills: 12, span: 6 },
  collector: { label: "GRAB ALL", goal: "GRAB ALL CANISTERS" },
  closeCall: { label: "CLOSE CALL", goal: "KILL 7 UP CLOSE", kills: 7, near: 50 },
  keepAway: { label: "GUARD DRONE", goal: "GUARD THE DRONE" },
  elite: { label: "ELITE!", goal: "KILL THE ELITE", hpMult: 9, radiusMult: 1.4, dmgMult: 1.5 },
  vent: { label: "VENT!", goal: "STAY OUT OF THE VENT", r: 55, slow: 0.6, push: 40, chase: 34, limit: 2.5 },
  // Fight plan stage 3 (2026-12-04): the lab gasses the spot the diver stands on. The cloud grows to r over grow s; from safe s on, a diver inside
  // it for tick s loses a heart (and the reward), and mutants inside take dpsMult x player damage a second. Lead the pack through it.
  gas: { label: "GAS LEAK!", goal: "GET OUT OF THE GAS", r: 120, grow: 2.5, safe: 1.2, tick: 1.2, dpsMult: 1.2, step: 0.25 },
  // Fight plan stage 4: the lab shuts a door across the room, off units above or below the diver (seeded), warn s after it is marked. For hold s
  // it is a wall like any other (world.walls, temp: true): the room is smaller, and what is on the far side waits there. It lifts when the event ends.
  // A hit taken while it is shut loses the reward (Mathew 2026-12-04: "make the bulkhead failable"; it paid 10 times in 10). The door still
  // stays shut for the whole hold, so a hit is never a way out.
  bulkhead: { label: "BULKHEAD!", goal: "NO HITS WHILE SEALED", off: 110, warn: 1.5, hold: 6, thick: 24 },
};
// The dose station (fight plan stage 3): floor STATION_TIER's event is always a hold zone dressed as one of DOSE's machines, paying an item pick.
// It pulls the pack onto the diver just before the boss, and can be skipped. spec.station marks it; eventText gives it its own name.
export const STATION = Object.freeze({ label: "DOSE STATION", goal: "STAND AT THE STATION" }), STATION_TIER = 5;
export const eventText = (spec) => (spec?.station ? STATION : CHALLENGE_DEFS[spec.type]);
export const EVENT_MAX = { holdZone: 12, noDash: 12, untouched: 12, hunt: 12, frenzy: 12, collector: 12, closeCall: 12, keepAway: 10, elite: 12, vent: 8, gas: 8, bulkhead: 8 };
export const EVENT_GAP = 5; // seconds of nothing between two events
export const EVENT_END_LIMIT = BUILD_END; // an event must be able to end by here (the surge starts)
export const REWARDS = ["pick", "heal", "levelUp"];
const EVENT_START_MIN = OPEN_SECONDS, EVENTS_PER_TIER = [0, 1, 1, 1, 1];

const between = (rng, lo, hi) => lo + rng() * (hi - lo);
// Ranges below were tuned on the 360x640 arena; scaled lazily (world.js and this module import each other).
const sx = () => ARENA.w / 360, sy = () => ARENA.h / 640;
const point = (rng) => ({ x: Math.round(between(rng, 40 * sx(), 320 * sx())), y: Math.round(between(rng, 100 * sy(), 540 * sy())) });

function params(type, rng) {
  if (type === "holdZone") return { zone: { x: Math.round(between(rng, 60 * sx(), 300 * sx())), y: Math.round(between(rng, 120 * sy(), 520 * sy())), r: CHALLENGE_DEFS.holdZone.r } };
  if (type === "hunt") return { edge: Math.floor(rng() * 4), along: rng() };
  if (type === "collector") return { canisters: [point(rng), point(rng), point(rng), point(rng)] };
  if (type === "keepAway") return { waypoints: [point(rng), point(rng), point(rng)] };
  if (type === "elite") return { kind: rng() < 0.5 ? "runner" : "swarmer", edge: Math.floor(rng() * 4), along: rng() };
  return {};
}

// One seeded event for `tier` starting no earlier than `earliest`, or null when its window no longer fits before the surge.
function drawSpec(seedKey, rng, tier, i, earliest, station = false) {
  const drawn = CHALLENGE_TYPES[Math.floor(rng() * CHALLENGE_TYPES.length)], rolled = REWARDS[Math.floor(rng() * REWARDS.length)]; // both always drawn: the same rng calls whatever the floor
  const type = station ? "holdZone" : drawn;
  const reward = station ? "pick" : type === "vent" || type === "gas" || type === "bulkhead" ? "heal" : rolled;
  const latest = EVENT_END_LIMIT - EVENT_MAX[type];
  const at = Math.round(between(rng, earliest, latest) * 10) / 10;
  if (at > latest || at < earliest) return null;
  return { tier, type, at, reward, ...(station ? { station: true } : {}), ...params(type, rngFor(seedKey, "challenge" + tier + "." + i)) };
}

// Endless: one seeded event per regular endless tier, none on endless boss tiers (like the boss floor).
export function endlessChallenges(seedKey, tier) {
  if (isBossTier(tier)) return [];
  const spec = drawSpec(seedKey, rngFor(seedKey, "endlessChallenge" + tier), tier, 0, EVENT_START_MIN);
  return spec ? [spec] : [];
}

export function challengeSchedule(seedKey) {
  const rng = rngFor(seedKey, "challenges"), out = [];
  for (let tier = 1; tier < FINAL_TIER; tier++) {
    const specs = [];
    let earliest = EVENT_START_MIN;
    for (let i = 0; i < EVENTS_PER_TIER[tier - 1]; i++) {
      const spec = drawSpec(seedKey, rng, tier, i, earliest, tier === STATION_TIER);
      if (!spec) break; // the window is too short: drop this and any later event
      specs.push(spec);
      earliest = spec.at + EVENT_MAX[spec.type] + EVENT_GAP;
    }
    out.push(specs);
  }
  return out;
}

function push(world, type, status, reward) {
  world.events.challenge = { type, status, reward };
}

export const HUNT_ESCAPE = 7, VIP_SPEED = 80, VIP_HOLD = 8, VIP_HP = 5, VIP_SAFE = 1, VIP_FOLLOW = 30, VIP_KNOCK = 24, CANISTER_REACH = 20, CANISTER_FADE = 10, NO_DASH_HOLD = 12, VENT_HOLD = 8;

// Makes room for a challenge enemy on a full field by replacing the oldest plain grunt.
function makeRoom(world) {
  if (world.enemies.length + (world.vip ? 1 : 0) >= world.cap) {
    const i = world.enemies.findIndex((e) => e.type !== "boss" && e.type !== "marked" && !e.elite);
    if (i >= 0) world.enemies.splice(i, 1);
  }
}

const farFrom = (p, q, d) => M.hypot(p.x - q.x, p.y - q.y) >= d;

// The vent zone: seeded in the VIEW-sized box around the player, never on the player (resampled a few times, then taken as is).
function placeVent(world, tier) {
  const rng = rngFor(world.day.seedKey, "vent" + tier), p = world.player, r = CHALLENGE_DEFS.vent.r;
  let v;
  for (let i = 0; i < 6; i++) {
    v = {
      x: Math.min(ARENA.w, Math.max(0, Math.round(p.x + (rng() - 0.5) * VIEW.w))),
      y: Math.min(ARENA.h, Math.max(0, Math.round(p.y + (rng() - 0.5) * VIEW.h))), r, dir: rng() * Math.PI * 2,
    };
    if (farFrom(p, v, r + 10)) break;
  }
  return v;
}

export function startChallenge(world, spec) {
  const c = world.challenge = { ...spec, status: "active", progress: 0, t: 0, startT: world.t, dashes0: world.dashCount };
  if (c.zone) c.zone = { ...c.zone, ...clearOfWalls(world, c.zone, 24) }; // a room with walls: the marker moves to the nearest clear spot
  if (spec.type === "hunt") {
    makeRoom(world);
    c.markedId = spawnEnemy(world, "marked", world.plan.hpMult, world.plan.dmgMult, spec.edge, spec.along).id;
  } else if (spec.type === "elite") {
    makeRoom(world);
    const d = CHALLENGE_DEFS.elite, e = spawnEnemy(world, spec.kind ?? "runner", world.plan.hpMult, world.plan.dmgMult, spec.edge, spec.along);
    e.elite = true; e.hp *= d.hpMult; e.maxHp *= d.hpMult; e.radius *= d.radiusMult; e.dmg *= d.dmgMult;
    c.eliteId = e.id;
  } else if (spec.type === "vent") {
    c.vent = placeVent(world, spec.tier); c.inVent = 0;
  } else if (spec.type === "bulkhead") {
    const d = CHALLENGE_DEFS.bulkhead, p = world.player, room = (y) => y > 60 && y < ARENA.h - 60;
    let side = rngFor(world.day.seedKey, "bulkhead" + spec.tier)() < 0.5 ? -1 : 1;
    if (!room(p.y + side * d.off) || (world.pod && (world.pod.y < p.y + side * d.off) !== (p.y < p.y + side * d.off))) side = -side; // inside the room, and never between the diver and a landed pod
    c.door = { x: 0, y: Math.round(p.y + side * d.off - d.thick / 2), w: ARENA.w, h: d.thick, temp: true }; c.shut = false;
  } else if (spec.type === "gas") {
    c.gas = { x: world.player.x, y: world.player.y, r: 0 }; c.inGas = 0; c.gasAcc = 0;
  } else if (spec.type === "collector") {
    c.canisters = spec.canisters.map((q) => ({ ...clearOfWalls(world, q, 14), taken: false }));
    c.fadeT = CANISTER_FADE;
  } else if (spec.type === "keepAway") {
    world.vip = { ...clearOfWalls(world, spec.waypoints[0], 12), r: 10, hp: VIP_HP, safeT: 0 };
  }
  push(world, spec.type, "start", spec.reward);
}

export function applyHeal(world) {
  healPlayer(world, 1);
}

// One owned augment below L3 (sorted ids, seeded by tier) gets +1 through the normal pick path. Returns false when none qualifies.
function levelUp(world, tier) {
  const ids = [...world.owned].filter(([, l]) => l < 3).map(([id]) => id).sort();
  if (!ids.length) return false;
  const id = ids[Math.floor(rngFor(world.day.seedKey, "lvl" + tier)() * ids.length)];
  return takePick(world, "event", [id], id);
}

function payout(world, c) {
  if (c.reward === "pick") world.eventPickDue = c;
  else if (c.reward === "levelUp") { if (!levelUp(world, c.tier)) { c.reward = "heal"; applyHeal(world); } }
  else if (c.reward === "heal") applyHeal(world);
}

function finish(world, status) {
  const c = world.challenge;
  c.status = status; c.endT = world.tierT;
  if (c.door && c.shut) { c.shut = false; setWalls(world, world.walls.filter((q) => q !== c.door)); } // the bulkhead lifts, however the event ended
  if (c.type === "hunt") world.enemies = world.enemies.filter((e) => e.id !== c.markedId);
  else if (c.type === "collector") c.canisters = [];
  else if (c.type === "keepAway") world.vip = null;
  else if (c.type === "elite" && status === "failed") world.enemies = world.enemies.filter((e) => e.id !== c.eliteId); // failing costs only the reward
  if (status === "won") { world.eventsWon = (world.eventsWon || 0) + 1; payout(world, c); } // eventsWon: the career receipt (career.js)
  push(world, c.type, status, c.reward);
}

export function tickChallenge(world, dt) {
  const c = world.challenge;
  if (!c || c.status !== "active") return;
  c.t += dt;
  const def = CHALLENGE_DEFS[c.type], p = world.player;
  const mine = world.killLog.filter((k) => k.t >= c.startT);
  if (c.type === "holdZone") {
    if (M.hypot(p.x - c.zone.x, p.y - c.zone.y) <= c.zone.r) c.progress += dt;
    if (c.progress >= def.hold) finish(world, "won");
  } else if (c.type === "noDash") {
    if (world.dashCount > c.dashes0) finish(world, "failed");
    else if (c.t >= NO_DASH_HOLD) finish(world, "won");
  } else if (c.type === "untouched") {
    c.progress = world.t - Math.max(c.startT, world.lastHurtT);
    if (c.progress >= def.hold) finish(world, "won");
  } else if (c.type === "frenzy") {
    for (let i = 0; i + def.kills <= mine.length; i++) {
      if (mine[i + def.kills - 1].t - mine[i].t <= def.span) { c.progress = def.kills; break; }
    }
    if (c.progress >= def.kills) finish(world, "won");
  } else if (c.type === "closeCall") {
    c.progress = Math.max(c.progress, mine.filter((k) => k.near <= def.near).length);
    if (c.progress >= def.kills) finish(world, "won");
  } else if (c.type === "hunt") {
    if (mine.some((k) => k.id === c.markedId)) finish(world, "won");
    else if (c.t >= HUNT_ESCAPE) finish(world, "failed");
  } else if (c.type === "collector") {
    for (const q of c.canisters) if (!q.taken && M.hypot(p.x - q.x, p.y - q.y) <= CANISTER_REACH) q.taken = true;
    c.progress = c.canisters.filter((q) => q.taken).length;
    c.fadeT -= dt;
    if (c.progress >= c.canisters.length) finish(world, "won");
    else if (c.fadeT <= 0) finish(world, "failed");
  } else if (c.type === "keepAway") {
    const v = world.vip, d = M.hypot(p.x - v.x, p.y - v.y), step = Math.min(VIP_SPEED * dt, Math.max(0, d - VIP_FOLLOW));
    if (d > 0) { v.x += ((p.x - v.x) / d) * step; v.y += ((p.y - v.y) / d) * step; }
    v.safeT = Math.max(0, v.safeT - dt);
    for (const e of world.enemies) {
      if (e.dead || e.hp <= 0 || e.boss) continue;
      const ed = M.hypot(e.x - v.x, e.y - v.y);
      if (ed > e.radius + v.r) continue;
      const ux = ed ? (e.x - v.x) / ed : 1, uy = ed ? (e.y - v.y) / ed : 0, out = e.radius + v.r + VIP_KNOCK;
      e.x = v.x + ux * out; e.y = v.y + uy * out; // shoved clear, so one enemy costs one hit
      if (v.safeT <= 0) { v.hp--; v.safeT = VIP_SAFE; }
    }
    if (v.hp <= 0) finish(world, "failed");
    else if (c.t >= VIP_HOLD) finish(world, "won");
  } else if (c.type === "elite") {
    if (mine.some((k) => k.id === c.eliteId)) finish(world, "won");
  } else if (c.type === "vent") {
    const v = c.vent, d = M.hypot(p.x - v.x, p.y - v.y), step = Math.min(def.chase * dt, d);
    if (d > 0) { v.x += ((p.x - v.x) / d) * step; v.y += ((p.y - v.y) / d) * step; }
    if (d <= v.r) c.inVent += dt;
    c.progress = c.t;
    if (c.inVent >= def.limit) finish(world, "failed");
    else if (c.t >= VENT_HOLD) finish(world, "won");
  } else if (c.type === "bulkhead") {
    c.progress = c.t;
    if (!c.shut && c.t >= def.warn) { c.shut = true; c.shutAt = world.t; setWalls(world, [...world.walls, c.door]); }
    c.hit = c.shut && world.lastHurtT >= c.shutAt; // a hit taken behind the shut door
    if (c.t >= def.warn + def.hold) { finish(world, c.hit ? "failed" : "won"); return; }
  } else if (c.type === "gas") {
    const g = c.gas;
    g.r = def.r * Math.min(1, c.t / def.grow);
    c.progress = c.t;
    if (c.t >= def.safe) {
      c.gasAcc += dt;
      if (c.gasAcc >= def.step) { // the cloud burns mutants in steps, like a vat's puddle
        c.gasAcc -= def.step;
        for (const e of [...world.enemies]) if (!e.dead && e.hp > 0 && M.hypot(e.x - g.x, e.y - g.y) <= g.r) applyDamage(world, e, world.stats.damage * def.dpsMult * def.step, { source: "event", tick: true });
      }
      if (M.hypot(p.x - g.x, p.y - g.y) <= g.r) c.inGas += dt; else c.inGas = 0;
      if (c.inGas >= def.tick) { hurtPlayer(world, 1, null); finish(world, "failed"); return; }
    }
    if (c.t >= EVENT_MAX.gas) { finish(world, "won"); return; }
  }
  if (c.status === "active" && c.t >= EVENT_MAX[c.type]) finish(world, "failed");
}

// Called once when the tier clock hits TIER_SECONDS: anything still active fails (events normally end well before).
export function endTierChallenge(world) {
  const c = world.challenge;
  if (!c || c.status !== "active") return;
  finish(world, "failed");
}
