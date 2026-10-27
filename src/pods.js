// Drop pods: a seeded pod lands at a fixed time in tiers 1-7 (and every endless tier) and sells 3 augments at the current shop price.
// It crashes in from the nearest top/left/right arena edge (state "flying", ARRIVE_SECONDS, ease-out), then is "landed"; life (6 s) only counts down once landed.
// A landed pod is open on the first tick the player is inside its radius (leaving closes it); one buy consumes it. A flying pod is never open. The fight never pauses.
// PodSpec = { tier, at, candidates: [{x,y}] x 6 }. Positions are seeded; landPod picks one that is clear of the player and any challenge zone.
import { rngFor } from "./rng.js";
import { shopBuy } from "./economy.js";
import { FINAL_TIER } from "./waves.js";
import { ARENA } from "./world.js";

export const POD = { radius: 26, life: 6, clearance: 80, chance: 0.6 };
export const ARRIVE_SECONDS = 0.5;
const BAR_BAND = 560;
const CANDIDATES = 6, AT_MIN = 4, AT_SPAN = 14;

function makeSpec(rng, tier) {
  const at = AT_MIN + rng() * AT_SPAN;
  const candidates = [];
  for (let i = 0; i < CANDIDATES; i++) {
    candidates.push({ x: POD.radius + rng() * (ARENA.w - 2 * POD.radius), y: POD.radius + rng() * (ARENA.h - 2 * POD.radius) });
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

// The breach: the nearest of the top, left and right edges (never the bottom; a landing in the bottom band, under the pod bar, uses the top). Geometry only, no rng.
function entry({ x, y }) {
  if (y > BAR_BAND) return { side: "top", from: { x, y: 0 } };
  const d = [[y, "top", { x, y: 0 }], [x, "left", { x: 0, y }], [ARENA.w - x, "right", { x: ARENA.w, y }]].reduce((a, b) => (b[0] < a[0] ? b : a));
  return { side: d[1], from: d[2] };
}

// Where the pod is drawn: ease-out from its breach to the landing spot.
export function podPos(pod) {
  if (pod.state !== "flying") return { x: pod.x, y: pod.y };
  const u = Math.min(1, pod.arriveT / ARRIVE_SECONDS), e = 1 - (1 - u) ** 3;
  return { x: pod.from.x + (pod.x - pod.from.x) * e, y: pod.from.y + (pod.y - pod.from.y) * e };
}

// Avoids the active challenge zone and this tier's scheduled one (it may start after the pod lands).
export function landPod(world, spec, offers) {
  const p = world.player;
  const zones = [world.challenge?.zone, world.challenges?.[spec.tier - 1]?.zone].filter(Boolean);
  const outside = (c) => !zones.some((z) => dist(c, z) < z.r + 30);
  const farthest = (list) => list.reduce((best, k) => (dist(k, p) > dist(best, p) ? k : best));
  const cs = spec.candidates;
  const c = cs.find((k) => dist(k, p) >= POD.clearance && outside(k)) ?? farthest(cs.filter(outside).length ? cs.filter(outside) : cs);
  world.pod = { x: c.x, y: c.y, life: POD.life, open: false, bought: false, offers, state: "flying", arriveT: 0, ...entry(c) };
  return world.pod;
}

export function tickPod(world, dt) {
  const pod = world.pod;
  if (!pod) return;
  if (pod.state === "flying") {
    pod.arriveT += dt;
    if (pod.arriveT < ARRIVE_SECONDS) return;
    pod.arriveT = ARRIVE_SECONDS; pod.state = "landed";
    return;
  }
  pod.life -= dt;
  if (pod.life <= 0) { world.pod = null; return; }
  pod.open = dist(world.player, pod) <= POD.radius;
}

export function buyFromPod(world, id) {
  const pod = world.pod;
  if (!pod || pod.state !== "landed" || !pod.open || pod.bought || !pod.offers.includes(id)) return false;
  if (!shopBuy(world.wallet, world.owned, id, world.tier)) return false;
  pod.bought = true;
  world.pod = null;
  return true;
}
