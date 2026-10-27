// Drop pods: free bonus pods, tiers 1-5 (1,1,1,2,2 per floor) and one per endless tier. A pod crashes in from the nearest top/left/right arena edge
// (state "flying", ARRIVE_SECONDS, ease-out), then is "landed"; life (6 s) only counts down once landed.
// A landed pod is open while the player is inside its radius. Entering it (world.js openPod) removes the pod and pauses the fight for a 3-card pick
// (world.state "pick", world.pendingPick). A flying pod is never open.
// PodSpec = { tier, index, at, candidates: [{x,y}] x 6 }. Positions are seeded; landPod picks one that is clear of the player and any challenge zone.
// `at` is seeded in [AT_MIN, TIER_SECONDS - SURGE_SECONDS - life] (endless: up to TIER_SECONDS - life), so a pod never lands in the last `life` seconds of a tier;
// two pods on a floor are at least GAP seconds apart (more than life + ARRIVE_SECONDS, so at most one pod is live).
import { rngFor } from "./rng.js";
import { SURGE_SECONDS, TIER_SECONDS } from "./waves.js";
import { ARENA } from "./world.js";

export const POD = { radius: 26, life: 6, clearance: 80 };
export const ARRIVE_SECONDS = 0.5;
const CANDIDATES = 6, AT_MIN = 3, GAP = 8, PODS_PER_TIER = [1, 1, 1, 2, 2];

function candidatesFor(rng) {
  const out = [];
  for (let i = 0; i < CANDIDATES; i++) out.push({ x: POD.radius + rng() * (ARENA.w - 2 * POD.radius), y: POD.radius + rng() * (ARENA.h - 2 * POD.radius) });
  return out;
}

// The landing times for n pods in [AT_MIN, latest]: n = 1 anywhere, n = 2 with the second at least GAP after the first.
function times(rng, n, latest) {
  if (n === 1) return [AT_MIN + rng() * (latest - AT_MIN)];
  const first = AT_MIN + rng() * (latest - GAP - AT_MIN);
  return [first, first + GAP + rng() * (latest - first - GAP)];
}

// Tiers 1-5: one PodSpec[] each (index = tier - 1). The boss floor has none.
export function podSchedule(seedKey) {
  const rng = rngFor(seedKey, "pods");
  return PODS_PER_TIER.map((n, ti) => {
    const ats = times(rng, n, TIER_SECONDS - SURGE_SECONDS - POD.life);
    return ats.map((at, index) => ({ tier: ti + 1, index, at, candidates: candidatesFor(rng) }));
  });
}

export const endlessPod = (seedKey, tier) => {
  const rng = rngFor(seedKey, "endlessPod" + tier);
  const [at] = times(rng, 1, TIER_SECONDS - POD.life);
  return { tier, index: 0, at, candidates: candidatesFor(rng) };
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// The breach: the nearest of the top, left and right edges (never the bottom). Geometry only, no rng.
function entry({ x, y }) {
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
  const zones = [world.challenge?.zone, ...(world.challenges?.[spec.tier - 1] ?? []).map((s) => s.zone)].filter(Boolean);
  const outside = (c) => !zones.some((z) => dist(c, z) < z.r + 30);
  const farthest = (list) => list.reduce((best, k) => (dist(k, p) > dist(best, p) ? k : best));
  const cs = spec.candidates;
  const c = cs.find((k) => dist(k, p) >= POD.clearance && outside(k)) ?? farthest(cs.filter(outside).length ? cs.filter(outside) : cs);
  world.pod = { x: c.x, y: c.y, life: POD.life, open: false, offers, state: "flying", arriveT: 0, ...entry(c) };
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
