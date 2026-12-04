// Drop pods: free bonus pods, tiers 1-5 (1,1,1,2,2 per floor) and one per endless tier. A pod first strains at the nearest top/left/right arena edge
// (state "breaching", BREACH_WARN; world.events.pod gets {kind: "warn"}: sirens, the wall groans), then crashes through it ("flying", ARRIVE_SECONDS, ease-out; world.events.pod gets
// {kind: "breach"}), then is "landed" ({kind: "land"}; enemies within SCATTER.radius are thrown clear). life (8 s) only counts down once landed.
// A landed pod is open while the player is inside its radius. Entering it (world.js openPod) removes the pod and pauses the fight for a 3-card pick
// (world.state "pick", world.pendingPick). A flying pod is never open.
// PodSpec = { tier, index, at, candidates: [{x,y}] x 6 }. Positions are seeded; landPod picks one that is clear of the player and any challenge zone.
// `at` is seeded in [OPEN_SECONDS, BUILD_END] (the build window; endless: [AT_MIN, TIER_SECONDS - life]);
// two pods on a floor are at least GAP seconds apart (more than life + ARRIVE_SECONDS, so at most one pod is live).
import { rngFor } from "./rng.js";
import { BUILD_END, OPEN_SECONDS, TIER_SECONDS } from "./waves.js";
import { ARENA } from "./world.js";
import * as M from "./dmath.js";
import { inWall, pushOut } from "./walls.js";

export const POD = { radius: 26, life: 8, clearance: 80 }; // 8 s landed (was 6): time to swim to it; the edge arrow pulses while it is off-screen
export const ARRIVE_SECONDS = 0.5, BREACH_WARN = 0.5; // world art plan C-01: the warning at the wall, before the pod breaks through
export const SCATTER = { radius: 70, push: 24, stun: 0.3 }; // the landing throws non-boss enemies up to `push` units clear (half at the edge) and staggers them (Mathew 2026-11-04); push 36 broke the synergy bound (31%), 24 holds it (28%)
const CANDIDATES = 6, AT_MIN = 3, GAP = 9, PODS_PER_TIER = [1, 1, 1, 2, 1]; // GAP >= BREACH_WARN + ARRIVE_SECONDS + life, so at most one pod is live; the warning is 0.5 s so GAP (and every day's pod times) stays 9.
// Depth 5 dropped its second pod (was [1, 1, 1, 2, 2]; 2026-11-05, with breach spawns): measured on 540-run test and holdout samples the game cleared
// 31-34% of synergy runs with a median of 11 items, over the 30% and 10 bounds; one pod fewer before the boss floor gives 26% and 10 on both.

function candidatesFor(rng) {
  const out = [];
  for (let i = 0; i < CANDIDATES; i++) out.push({ x: POD.radius + rng() * (ARENA.w - 2 * POD.radius), y: POD.radius + rng() * (ARENA.h - 2 * POD.radius) });
  return out;
}

// The landing times for n pods in [earliest, latest]: n = 1 anywhere, n = 2 with the second at least GAP after the first.
function times(rng, n, earliest, latest) {
  if (n === 1) return [earliest + rng() * (latest - earliest)];
  const first = earliest + rng() * (latest - GAP - earliest);
  return [first, first + GAP + rng() * (latest - first - GAP)];
}

// Tiers 1-5: one PodSpec[] each (index = tier - 1). The boss floor has none.
export function podSchedule(seedKey) {
  const rng = rngFor(seedKey, "pods");
  return PODS_PER_TIER.map((n, ti) => {
    const ats = times(rng, n, OPEN_SECONDS, Math.min(BUILD_END, TIER_SECONDS - POD.life)); // a pod always lives out its full life before the floor ends
    return ats.map((at, index) => ({ tier: ti + 1, index, at, candidates: candidatesFor(rng) }));
  });
}

// From depth ENDLESS_POD_SPARSE_FROM an endless pod lands on even depths only (2026-11-22 board audit, docs/2026-11-22-endless-outlier-audit.md):
// a pod every 25 s plus events gave the top runs 35-39 items by depth 60, every key item at L3 by depth 30. Vampire Survivors and
// Brotato slow level-ups as a run goes on for the same reason. Events and boss rewards are unchanged.
export const ENDLESS_POD_SPARSE_FROM = 16;
export const endlessPodDue = (tier) => tier < ENDLESS_POD_SPARSE_FROM || tier % 2 === 0;

export const endlessPod = (seedKey, tier) => {
  const rng = rngFor(seedKey, "endlessPod" + tier);
  const [at] = times(rng, 1, AT_MIN, TIER_SECONDS - POD.life);
  return { tier, index: 0, at, candidates: candidatesFor(rng) };
};

const dist = (a, b) => M.hypot(a.x - b.x, a.y - b.y);

// The breach: the nearest of the top, left and right edges (never the bottom). Geometry only, no rng.
function entry({ x, y }) {
  const d = [[y, "top", { x, y: 0 }], [x, "left", { x: 0, y }], [ARENA.w - x, "right", { x: ARENA.w, y }]].reduce((a, b) => (b[0] < a[0] ? b : a));
  return { side: d[1], from: d[2] };
}

// Where the pod is drawn: ease-out from its breach to the landing spot.
export function podPos(pod) {
  if (pod.state === "breaching") return { x: pod.from.x, y: pod.from.y };
  if (pod.state !== "flying") return { x: pod.x, y: pod.y };
  const u = Math.min(1, pod.arriveT / ARRIVE_SECONDS), v = 1 - u, e = 1 - v * v * v;
  return { x: pod.from.x + (pod.x - pod.from.x) * e, y: pod.from.y + (pod.y - pod.from.y) * e };
}

// Avoids the active challenge zone and this tier's scheduled one (it may start after the pod lands).
export function landPod(world, spec, offers) {
  const p = world.player;
  const zones = [world.challenge?.zone, ...(world.challenges?.[spec.tier - 1] ?? []).map((s) => s.zone)].filter(Boolean);
  const door = world.challenge?.shut ? world.challenge.door : null; // a shut bulkhead: the pod lands on the diver's side of it
  const outside = (c) => !zones.some((z) => dist(c, z) < z.r + 30) && !inWall(world.walls ?? [], c.x, c.y, POD.radius + 4) && (!door || (c.y < door.y) === (p.y < door.y)); // never on a zone or in a wall
  const farthest = (list) => list.reduce((best, k) => (dist(k, p) > dist(best, p) ? k : best));
  const cs = spec.candidates;
  const c = { ...(cs.find((k) => dist(k, p) >= POD.clearance && outside(k)) ?? farthest(cs.filter(outside).length ? cs.filter(outside) : cs)) }; // a copy: the spec's candidates are never moved
  if (door && (c.y < door.y) !== (p.y < door.y)) c.y = 2 * (door.y + door.h / 2) - c.y; // every candidate was on the far side: mirror it across the door
  if (world.walls?.length) Object.assign(c, pushOut(world.walls, c.x, c.y, POD.radius + 4)); // every candidate was walled in: the nearest clear spot
  world.pod = { x: c.x, y: c.y, life: POD.life, open: false, offers, state: "breaching", warnT: 0, arriveT: 0, ...entry(c) };
  world.events.pod.push({ kind: "warn", x: world.pod.from.x, y: world.pod.from.y, side: world.pod.side });
  return world.pod;
}

export function tickPod(world, dt) {
  const pod = world.pod;
  if (!pod) return;
  if (pod.state === "breaching") {
    pod.warnT += dt;
    if (pod.warnT < BREACH_WARN) return;
    pod.state = "flying";
    world.events.pod.push({ kind: "breach", x: pod.from.x, y: pod.from.y, side: pod.side });
    world.breaches = world.breaches || [];
    world.breaches.push({ from: pod.from, side: pod.side, t: world.t });
    return;
  }
  if (pod.state === "flying") {
    pod.arriveT += dt;
    if (pod.arriveT < ARRIVE_SECONDS) return;
    pod.arriveT = ARRIVE_SECONDS; pod.state = "landed";
    world.events.pod.push({ kind: "land", x: pod.x, y: pod.y });
    scatterFrom(world, pod);
    return;
  }
  pod.life -= dt;
  if (pod.life <= 0) { world.pod = null; return; }
  pod.open = dist(world.player, pod) <= POD.radius;
}

// The landing shove: every live non-boss enemy within SCATTER.radius is pushed straight away from the pod (full push at the centre, half at the
// edge) and stunned for SCATTER.stun, clamped to the arena. It scatters a pack; it never damages.
function scatterFrom(world, pod) {
  for (const e of world.enemies) {
    if (e.dead || e.hp <= 0 || e.boss || e.type === "boss") continue;
    const dx = e.x - pod.x, dy = e.y - pod.y, d = M.hypot(dx, dy);
    if (d >= SCATTER.radius) continue;
    const n = d || 1, k = SCATTER.push * (1 - 0.5 * (d / SCATTER.radius)), ux = d ? dx / n : 1, uy = d ? dy / n : 0;
    e.x = Math.min(ARENA.w, Math.max(0, e.x + ux * k));
    e.y = Math.min(ARENA.h, Math.max(0, e.y + uy * k));
    e.stunT = Math.max(e.stunT ?? 0, SCATTER.stun);
  }
}
