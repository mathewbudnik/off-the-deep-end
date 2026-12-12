// Rooms with shape (fight plan stage 4, 2026-12-04): solid walls, as axis-aligned rects { x, y, w, h } in arena units. Pure data and geometry;
// world.js applies them (bodies, shots, aim, steering) and render/draw.js draws them.
//   layoutFor(seedKey, tier)        -> "gaps" | "ring" | "pillars" | null. Floor 2 is always the wall with gaps, floor 4 the ring; floor 5's is
//                                      the day's (seeded). Floors 1 and 3, the boss floor and endless have no walls.
//   wallLayout(seedKey, tier, arena) -> rects for that floor ([] when it has none). Every layout leaves the arena centre clear (floors start there).
//   firstHit(walls, x1, y1, x2, y2, pad) -> 0..1 along the segment where it first enters a wall grown by pad, or null. A segment that starts
//                                      inside a grown wall ignores that wall (it is leaving it): bodies resting on a wall are not blind.
//   clearLine(walls, a, b, pad)     -> no wall between two points.
//   pushOut(walls, x, y, r)         -> the nearest point where a circle of radius r overlaps no wall.
//   moveClamped(walls, ox, oy, nx, ny, r) -> where a circle moving from (ox, oy) toward (nx, ny) ends up: it stops at a wall and slides along it.
//   buildNav(walls, arena)          -> { nodes, dist } : waypoints off each wall corner and the shortest path lengths between them.
//   steer(nav, walls, from, to, memo) -> the point to head for: `to` itself when the way is clear, else the waypoint on the shortest way round.
import { rngFor } from "./rng.js";
import * as M from "./dmath.js";

export const WALL_T = 24; // wall thickness: more than a dash or a lunge covers in one bot step (about 22 units), so nothing tunnels
export const LAYOUTS = ["gaps", "ring", "pillars"];
export const SIGHT_PAD = 4; // a dart's half width and a little: "in sight" means a dart can get there
export const NAV_PAD = 6, NAV_OFF = 20; // paths clear walls by NAV_PAD (under the smallest body radius); waypoints sit NAV_OFF off each corner
const GAP_W = 84, PILLAR = 30, ARRIVED = 4;

export function layoutFor(seedKey, tier) {
  if (tier === 2) return "gaps";
  if (tier === 4) return "ring";
  if (tier === 5) return LAYOUTS[Math.floor(rngFor(seedKey, "layout")() * LAYOUTS.length)];
  return null;
}

export function wallLayout(seedKey, tier, arena) {
  const name = layoutFor(seedKey, tier);
  if (!name) return [];
  const rng = rngFor(seedKey, "walls" + tier), W = arena.w, H = arena.h, r = (v) => Math.round(v);
  if (name === "gaps") { // one wall across the room, above or below the middle, with two gaps
    const y = r(H / 2 + (rng() < 0.5 ? -1 : 1) * H * 0.14 - WALL_T / 2), g1 = r(W * (0.14 + 0.16 * rng())), g2 = r(W * (0.66 + 0.16 * rng()));
    return [{ x: 0, y, w: g1 - GAP_W / 2, h: WALL_T }, { x: g1 + GAP_W / 2, y, w: g2 - g1 - GAP_W, h: WALL_T }, { x: g2 + GAP_W / 2, y, w: W - g2 - GAP_W / 2, h: WALL_T }];
  }
  if (name === "ring") { // a block above and a block below the middle: the lane round each is the ring
    const bw = r(W * 0.27), bh = r(H * 0.1), dx = r((rng() - 0.5) * W * 0.1);
    return [{ x: r(W / 2 - bw / 2 + dx), y: r(H * 0.25 - bh / 2), w: bw, h: bh }, { x: r(W / 2 - bw / 2 - dx), y: r(H * 0.75 - bh / 2), w: bw, h: bh }];
  }
  const out = []; // pillars: two columns, three rows, each nudged
  for (const u of [0.25, 0.75]) for (const v of [0.22, 0.5, 0.78]) out.push({ x: r(W * u + (rng() - 0.5) * 40 - PILLAR / 2), y: r(H * v + (rng() - 0.5) * 50 - PILLAR / 2), w: PILLAR, h: PILLAR });
  return out;
}

export const inWall = (walls, x, y, pad = 0) => walls.some((q) => x > q.x - pad && x < q.x + q.w + pad && y > q.y - pad && y < q.y + q.h + pad);

// Where the segment first enters rect q grown by pad (slab test), or null. A start inside the grown rect is not a hit.
function hitRect(q, x1, y1, x2, y2, pad) {
  const x0 = q.x - pad, xe = q.x + q.w + pad, y0 = q.y - pad, ye = q.y + q.h + pad;
  if (x1 > x0 && x1 < xe && y1 > y0 && y1 < ye) return null;
  const dx = x2 - x1, dy = y2 - y1;
  let t0 = 0, t1 = 1;
  if (dx === 0) { if (x1 <= x0 || x1 >= xe) return null; } else {
    const a = (x0 - x1) / dx, b = (xe - x1) / dx;
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  if (dy === 0) { if (y1 <= y0 || y1 >= ye) return null; } else {
    const a = (y0 - y1) / dy, b = (ye - y1) / dy;
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  return t0 < t1 ? t0 : null;
}

export function firstHit(walls, x1, y1, x2, y2, pad = 0) {
  let best = null;
  for (const q of walls) { const t = hitRect(q, x1, y1, x2, y2, pad); if (t !== null && (best === null || t < best)) best = t; }
  return best;
}

export const clearLine = (walls, a, b, pad = 0) => walls.length === 0 || firstHit(walls, a.x, a.y, b.x, b.y, pad) === null;

export function pushOut(walls, x, y, r) {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const q of walls) {
      const cx = Math.min(q.x + q.w, Math.max(q.x, x)), cy = Math.min(q.y + q.h, Math.max(q.y, y));
      const dx = x - cx, dy = y - cy, d = M.hypot(dx, dy);
      if (d >= r) continue;
      if (d > 0) { x = cx + (dx / d) * r; y = cy + (dy / d) * r; } // outside the rect, overlapping its edge or corner
      else { // the centre is inside the rect: out through the nearest side
        const l = x - q.x, rt = q.x + q.w - x, t = y - q.y, b = q.y + q.h - y, m = Math.min(l, rt, t, b);
        if (m === l) x = q.x - r; else if (m === rt) x = q.x + q.w + r; else if (m === t) y = q.y - r; else y = q.y + q.h + r;
      }
      moved = true;
    }
    if (!moved) break;
  }
  return { x, y };
}

const EPS = 0.01;
export function moveClamped(walls, ox, oy, nx, ny, r) {
  if (!walls.length) return { x: nx, y: ny };
  const start = pushOut(walls, ox, oy, r); // a body that began inside a wall (a spawn, a closing bulkhead) is out before it moves
  ox = start.x; oy = start.y;
  const t = firstHit(walls, ox, oy, nx, ny, r);
  if (t === null) return pushOut(walls, nx, ny, r);
  const k = Math.max(0, t - EPS), sx = ox + (nx - ox) * k, sy = oy + (ny - oy) * k; // stop just short, then slide the rest along one axis
  const tx = firstHit(walls, sx, sy, nx, sy, r), ty = firstHit(walls, sx, sy, sx, ny, r);
  const ax = tx === null ? 1 : Math.max(0, tx - EPS), ay = ty === null ? 1 : Math.max(0, ty - EPS);
  const viaX = Math.abs(nx - sx) * ax, viaY = Math.abs(ny - sy) * ay;
  return viaX >= viaY ? pushOut(walls, sx + (nx - sx) * ax, sy, r) : pushOut(walls, sx, sy + (ny - sy) * ay, r);
}

export function buildNav(walls, arena) {
  const nodes = [];
  for (const q of walls) for (const [cx, cy, sx, sy] of [[q.x, q.y, -1, -1], [q.x + q.w, q.y, 1, -1], [q.x, q.y + q.h, -1, 1], [q.x + q.w, q.y + q.h, 1, 1]]) {
    const x = cx + sx * NAV_OFF, y = cy + sy * NAV_OFF;
    if (x < NAV_PAD || x > arena.w - NAV_PAD || y < NAV_PAD || y > arena.h - NAV_PAD || inWall(walls, x, y, NAV_PAD)) continue;
    nodes.push({ x, y });
  }
  const n = nodes.length, dist = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (clearLine(walls, nodes[i], nodes[j], NAV_PAD)) dist[i][j] = dist[j][i] = M.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (dist[i][k] + dist[k][j] < dist[i][j]) dist[i][j] = dist[i][k] + dist[k][j];
  return { nodes, dist };
}

// memo: an object the caller keeps for one target and one frame ({} to start); it caches each waypoint's cost to `to`.
export function steer(nav, walls, from, to, memo = {}) {
  if (!nav || !nav.nodes.length || clearLine(walls, from, to, NAV_PAD)) return to;
  const { nodes, dist } = nav, n = nodes.length;
  if (!memo.cost) {
    const direct = nodes.map((q) => (clearLine(walls, q, to, NAV_PAD) ? M.hypot(q.x - to.x, q.y - to.y) : Infinity));
    memo.cost = nodes.map((_, i) => { let c = Infinity; for (let j = 0; j < n; j++) if (dist[i][j] + direct[j] < c) c = dist[i][j] + direct[j]; return c; });
  }
  let best = null, bestC = Infinity;
  for (let i = 0; i < n; i++) {
    if (memo.cost[i] === Infinity) continue;
    const d = M.hypot(nodes[i].x - from.x, nodes[i].y - from.y);
    if (d < ARRIVED) continue; // standing on a waypoint: head for the next one
    if (d + memo.cost[i] >= bestC || !clearLine(walls, from, nodes[i], NAV_PAD)) continue;
    bestC = d + memo.cost[i]; best = nodes[i];
  }
  return best ?? to;
}
