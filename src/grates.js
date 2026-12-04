// Breach spawns (world art plan C-04, Mathew 2026-11-04): every GRATE.every seconds a floor grate in view of the diver strains
// for GRATE.alert seconds (world.events.grate gets {kind: "alert"}: the grate bulges, silt jets through its bars, a low thud),
// then blows open and a pack of GRATE.pack grunts climbs out, briefly stunned ({kind: "burst"}). The hole stays for the floor
// (world.holes, drawing only). The pack is taken out of the regular off-screen stream (spawnAcc pays it back), so a floor's
// spawn count is unchanged; what changes is that a share of it arrives in front of you, with a tell.
// Not on a boss floor: the boss's warning and entrance own that floor's set piece. Seeded by its own stream, so spawnRng's order holds.
import { rngFor } from "./rng.js";
import { pickType, isBossTier } from "./waves.js";
import { ARENA } from "./world.js";
import { DOORS } from "./doors.js";
import * as M from "./dmath.js";
import { inWall } from "./walls.js";

// first/every: seconds of floor time. near: never closer than this to the diver; reach: how far across and down the view a grate may sit
// (inside the nominal 225 x 400 phone view, so it is seen; literal because world.js imports this module). edge: kept clear of the walls. spread: the pack climbs out within this of the grate centre.
export const GRATE = { first: 6, every: 7, pack: 3, alert: 0.8, near: 70, reach: { x: 92, y: 150 }, edge: 24, spread: 10, emerge: 0.3, holes: 12, tries: 8 };
const TILE = 16; // grates sit on the floor tile grid

export const gratesRng = (seedKey) => rngFor(seedKey, "grates");

// A tile-centred point in view of the diver, at least `near` away, clear of the walls, props and a pod; null if none of `tries` fit.
export function gratePoint(world, rng) {
  const p = world.player;
  for (let i = 0; i < GRATE.tries; i++) {
    const x = Math.floor((p.x + (rng() * 2 - 1) * GRATE.reach.x) / TILE) * TILE + TILE / 2;
    const y = Math.floor((p.y + (rng() * 2 - 1) * GRATE.reach.y) / TILE) * TILE + TILE / 2;
    if (x < GRATE.edge || x > ARENA.w - GRATE.edge || y < GRATE.edge || y > ARENA.h - GRATE.edge) continue;
    if (M.hypot(x - p.x, y - p.y) < GRATE.near) continue;
    if (world.props.some((q) => q.hp > 0 && M.hypot(x - q.x, y - q.y) < q.r + 12)) continue;
    if (world.walls?.length && inWall(world.walls, x, y, 14)) continue;
    if (world.pod && M.hypot(x - world.pod.x, y - world.pod.y) < 40) continue;
    return { x, y };
  }
  return null;
}

// Called from spawnWave once a step; spawn(type) places one grunt at this floor's strength and returns it.
export function tickGrates(world, dt, spawn) {
  if (isBossTier(world.tier)) return;
  const g = world.grate;
  if (g) {
    g.t += dt;
    if (g.t < GRATE.alert) return;
    world.grate = null;
    g.types.forEach((type, i) => {
      if (world.enemies.length + (world.vip ? 1 : 0) >= world.cap) return;
      const e = spawn(type), a = (i / g.types.length) * Math.PI * 2 + g.turn;
      e.x = g.x + M.cos(a) * GRATE.spread; e.y = g.y + M.sin(a) * GRATE.spread;
      e.stunT = GRATE.emerge; // climbing out: a beat to react before it moves
    });
    world.holes.push({ x: g.x, y: g.y, at: world.t });
    if (world.holes.length > GRATE.holes) world.holes.shift();
    world.events.grate.push({ kind: "burst", x: g.x, y: g.y });
    return;
  }
  if (world.tierT < world.grateNext || !(world.plan.spawnRate(world.tierT) > 0)) return; // a grate is part of the grunt stream: none while it is off
  if (world.enemies.length + (world.vip ? 1 : 0) + GRATE.pack > world.cap) return; // full: try again next step
  const at = gratePoint(world, world.grateRng);
  if (!at) { world.grateNext += 1; return; }
  world.grateNext += DOORS[world.door]?.grateEvery ?? GRATE.every; // VENTS: a breach twice as often
  const types = Array.from({ length: GRATE.pack }, () => pickType(world.grateRng, world.plan.mix));
  world.grate = { ...at, t: 0, types, turn: world.grateRng() * Math.PI * 2 };
  if (!DOORS[world.door]?.grateFree) world.spawnAcc -= GRATE.pack; // the regular stream pays for the pack (VENTS: its packs come on top)
  world.events.grate.push({ kind: "alert", x: at.x, y: at.y });
}
