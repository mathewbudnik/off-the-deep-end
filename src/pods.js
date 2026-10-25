// Drop pods: a seeded pod lands at a fixed time in tiers 1-7 (and every endless tier) and sells 3 augments at the current shop price.
// Standing inside it for openAfter seconds opens it (leaving closes it); one buy consumes it; it despawns after life seconds. The fight never pauses.
// PodSpec = { tier, at, candidates: [{x,y}] x 6 }. Positions are seeded; landPod picks one that is clear of the player and any challenge zone.
import { rngFor } from "./rng.js";
import { shopBuy } from "./economy.js";
import { FINAL_TIER } from "./waves.js";

export const POD = { radius: 26, life: 10, openAfter: 0.4, clearance: 80, chance: 0.6 };
const CANDIDATES = 6, AT_MIN = 4, AT_SPAN = 14, ARENA_W = 360, ARENA_H = 640;

function makeSpec(rng, tier) {
  const at = AT_MIN + rng() * AT_SPAN;
  const candidates = [];
  for (let i = 0; i < CANDIDATES; i++) {
    candidates.push({ x: POD.radius + rng() * (ARENA_W - 2 * POD.radius), y: POD.radius + rng() * (ARENA_H - 2 * POD.radius) });
  }
  return { tier, at, candidates };
}

// Tiers 1-7, one entry each: null (no pod) or a PodSpec. The draws are fixed per tier so one tier's roll never shifts another's.
export function podSchedule(seedKey) {
  const rng = rngFor(seedKey, "pods");
  const out = [];
  for (let tier = 1; tier < FINAL_TIER; tier++) {
    const roll = rng(), spec = makeSpec(rng, tier);
    out.push(roll < POD.chance ? spec : null);
  }
  return out;
}

export const endlessPod = (seedKey, tier) => makeSpec(rngFor(seedKey, "endlessPod" + tier), tier);

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Avoids the active challenge zone and this tier's scheduled one (it may start after the pod lands).
export function landPod(world, spec, offers) {
  const p = world.player;
  const zones = [world.challenge?.zone, world.challenges?.[spec.tier - 1]?.zone].filter(Boolean);
  const outside = (c) => !zones.some((z) => dist(c, z) < z.r + 30);
  const farthest = (list) => list.reduce((best, k) => (dist(k, p) > dist(best, p) ? k : best));
  const cs = spec.candidates;
  const c = cs.find((k) => dist(k, p) >= POD.clearance && outside(k)) ?? farthest(cs.filter(outside).length ? cs.filter(outside) : cs);
  world.pod = { x: c.x, y: c.y, life: POD.life, standT: 0, open: false, bought: false, offers };
  return world.pod;
}

export function tickPod(world, dt) {
  const pod = world.pod;
  if (!pod) return;
  pod.life -= dt;
  if (pod.life <= 0) { world.pod = null; return; }
  pod.standT = dist(world.player, pod) <= POD.radius ? pod.standT + dt : 0;
  pod.open = pod.standT >= POD.openAfter;
}

export function buyFromPod(world, id) {
  const pod = world.pod;
  if (!pod || !pod.open || pod.bought || !pod.offers.includes(id)) return false;
  if (!shopBuy(world.wallet, world.owned, id, world.tier)) return false;
  pod.bought = true;
  world.pod = null;
  return true;
}
