// Challenges: one seeded optional goal per tier (tiers 1-7, chance 0.7), started by world.js at a fixed time.
// challengeSchedule(seedKey) -> (null | Spec)[FINAL_TIER - 1], index i = tier i+1. Everything is seeded, never player-triggered.
// Runtime: world.challenge = null | { ...spec, status: "active" | "won" | "failed", progress, t, startT, dashes0 }.
// A finished challenge stays as a record until the tier ends. Won pays earn(wallet, reward) and adds to world.challengeGold.
// world.events.challenge holds only the latest change { type, status: "start" | "won" | "failed", reward }; main.js drains it.
// hunt: a marked enemy (c.markedId) spawns at the seeded edge/along (nothing drawn from spawnRng), flees, and must die within 12 s or it escapes unpaid.
// collector: c.canisters [{x,y,taken}] are touched within 20 units; c.fadeT counts 10 s down.
// keepAway: world.vip drone loops the 3 waypoints at 40 u/s; any enemy touching it fails; surviving 10 s wins.
// finish removes the marked enemy, canisters and drone.
import { rngFor } from "./rng.js";
import { coinScale, earn } from "./economy.js";
import { FINAL_TIER, TIER_SECONDS } from "./waves.js";
import { ARENA, spawnEnemy } from "./world.js";

export const CHALLENGE_TYPES = ["holdZone", "noDash", "untouched", "hunt", "frenzy", "collector", "closeCall", "keepAway"];
export const CHALLENGE_DEFS = {
  holdZone: { label: "Hold the zone", detail: "Stay in the circle 6s", minWindow: 14, reward: 140, r: 45, hold: 6 },
  noDash: { label: "No dash", detail: "Don't dash this tier", minWindow: 12, reward: 110, latestAt: 12 },
  untouched: { label: "Untouched", detail: "No damage for 8s", minWindow: 14, reward: 140, hold: 8 },
  hunt: { label: "Hunt the marked", detail: "Kill the marked one", minWindow: 14, reward: 180 },
  frenzy: { label: "Frenzy", detail: "10 kills in 6s", minWindow: 12, reward: 140, kills: 10, span: 6 },
  collector: { label: "Collector", detail: "Grab all 4 canisters", minWindow: 12, reward: 155 },
  closeCall: { label: "Close call", detail: "5 point-blank kills", minWindow: 15, reward: 155, kills: 5, near: 50 },
  keepAway: { label: "Keep away", detail: "Guard the drone 10s", minWindow: 14, reward: 180 },
};

const between = (rng, lo, hi) => lo + rng() * (hi - lo);
// Ranges below were tuned on the 360x640 arena; scaled lazily (world.js and this module import each other).
const sx = () => ARENA.w / 360, sy = () => ARENA.h / 640;
const point = (rng) => ({ x: Math.round(between(rng, 40 * sx(), 320 * sx())), y: Math.round(between(rng, 100 * sy(), 540 * sy())) });

function params(type, rng) {
  if (type === "holdZone") return { zone: { x: Math.round(between(rng, 60 * sx(), 300 * sx())), y: Math.round(between(rng, 120 * sy(), 520 * sy())), r: CHALLENGE_DEFS.holdZone.r } };
  if (type === "hunt") return { edge: Math.floor(rng() * 4), along: rng() };
  if (type === "collector") return { canisters: [point(rng), point(rng), point(rng), point(rng)] };
  if (type === "keepAway") return { waypoints: [point(rng), point(rng), point(rng)] };
  return {};
}

export function challengeSchedule(seedKey) {
  const rng = rngFor(seedKey, "challenges"), out = [];
  for (let tier = 1; tier < FINAL_TIER; tier++) {
    if (rng() >= 0.7) { out.push(null); continue; }
    const type = CHALLENGE_TYPES[Math.floor(rng() * CHALLENGE_TYPES.length)], def = CHALLENGE_DEFS[type];
    const latest = def.latestAt ?? TIER_SECONDS - def.minWindow;
    const at = Math.round(between(rng, 3, latest) * 10) / 10;
    out.push({ tier, type, at, reward: Math.round(def.reward * coinScale(tier)), ...params(type, rngFor(seedKey, "challenge" + tier)) });
  }
  return out;
}

function push(world, type, status, reward) {
  world.events.challenge = { type, status, reward };
}

const HUNT_ESCAPE = 12, VIP_SPEED = 40, VIP_HOLD = 10, CANISTER_REACH = 20, CANISTER_FADE = 10;

export function startChallenge(world, spec) {
  const c = world.challenge = { ...spec, status: "active", progress: 0, t: 0, startT: world.t, dashes0: world.dashCount };
  if (spec.type === "hunt") {
    if (world.enemies.length + (world.vip ? 1 : 0) >= world.cap) {
      const i = world.enemies.findIndex((e) => e.type !== "boss" && e.type !== "marked");
      if (i >= 0) world.enemies.splice(i, 1);
    }
    c.markedId = spawnEnemy(world, "marked", world.plan.hpMult, world.plan.dmgMult, spec.edge, spec.along).id;
  } else if (spec.type === "collector") {
    c.canisters = spec.canisters.map((q) => ({ x: q.x, y: q.y, taken: false }));
    c.fadeT = CANISTER_FADE;
  } else if (spec.type === "keepAway") {
    world.vip = { x: spec.waypoints[0].x, y: spec.waypoints[0].y, r: 8, wp: 0 };
  }
  push(world, spec.type, "start", spec.reward);
}

function finish(world, status) {
  const c = world.challenge;
  c.status = status;
  if (c.type === "hunt") world.enemies = world.enemies.filter((e) => e.id !== c.markedId);
  else if (c.type === "collector") c.canisters = [];
  else if (c.type === "keepAway") world.vip = null;
  if (status === "won") { earn(world.wallet, c.reward); world.challengeGold += c.reward; }
  push(world, c.type, status, c.reward);
}

export function tickChallenge(world, dt) {
  const c = world.challenge;
  if (!c || c.status !== "active") return;
  c.t += dt;
  const def = CHALLENGE_DEFS[c.type], p = world.player;
  const mine = world.killLog.filter((k) => k.t >= c.startT);
  if (c.type === "holdZone") {
    if (Math.hypot(p.x - c.zone.x, p.y - c.zone.y) <= c.zone.r) c.progress += dt;
    if (c.progress >= def.hold) finish(world, "won");
  } else if (c.type === "noDash") {
    if (world.dashCount > c.dashes0) finish(world, "failed");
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
    for (const q of c.canisters) if (!q.taken && Math.hypot(p.x - q.x, p.y - q.y) <= CANISTER_REACH) q.taken = true;
    c.progress = c.canisters.filter((q) => q.taken).length;
    c.fadeT -= dt;
    if (c.progress >= c.canisters.length) finish(world, "won");
    else if (c.fadeT <= 0) finish(world, "failed");
  } else if (c.type === "keepAway") {
    const v = world.vip, w = c.waypoints[v.wp], d = Math.hypot(w.x - v.x, w.y - v.y), step = VIP_SPEED * dt;
    if (d <= step) { v.x = w.x; v.y = w.y; v.wp = (v.wp + 1) % c.waypoints.length; }
    else { v.x += ((w.x - v.x) / d) * step; v.y += ((w.y - v.y) / d) * step; }
    if (world.enemies.some((e) => !e.dead && e.hp > 0 && Math.hypot(e.x - v.x, e.y - v.y) <= e.radius + v.r)) finish(world, "failed");
    else if (c.t >= VIP_HOLD) finish(world, "won");
  }
}

// Called once when the tier clock hits TIER_SECONDS: surviving noDash wins, anything else still active fails.
export function endTierChallenge(world) {
  const c = world.challenge;
  if (!c || c.status !== "active") return;
  finish(world, c.type === "noDash" ? "won" : "failed");
}
