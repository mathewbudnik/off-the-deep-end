// Destructible arena props (Gemini's spec, sprite_design_review_station, 2026-10-27): crates and cargo boxes are cover,
// the plasma barrel and the acid vat are hazards that hurt mutants only. Pure data and placement; world.js does collision and calls breakProp.
//   PROP_DEFS[type] = { hp (dart hits), r (body and hit radius, arena units; a little inside the art, so bumps are forgiving), scale (sprite draw scale), weight (placement odds), sprite, brk (break sheet), blast?, puddle? }
//   blast  = { radius, dmgMult (x player damage), push }: a burst on every mutant in range.
//   puddle = { radius, dpsMult (x player damage per second), dur }: a corrosive floor zone (world.effects kind "zone").
// A dash through any prop breaks it at once. Props block mutants, the player and enemy shots (cover); player darts chip each prop they cross and fly on.
// propSchedule(seedKey, tier, arena) -> [{ type, x, y }]: seeded, clear of the arena centre (where floors start) and the walls.
import { rngFor } from "./rng.js";
import * as M from "./dmath.js";

export const PROP_DEFS = {
  crate: { hp: 2, r: 8, scale: 1.25, weight: 4, sprite: "world/prop_sunken_wood_crate", brk: "world/prop_wood_crate_break", colour: "#8A5A32" },
  box: { hp: 3, r: 8, scale: 1.25, weight: 3, sprite: "world/prop_metal_cargo_box", brk: "world/prop_metal_box_break", colour: "#4A5C78" },
  barrel: { hp: 1, r: 7, scale: 1.2, weight: 2, sprite: "world/prop_hazard_barrel_plasma", brk: "world/prop_barrel_plasma_break", colour: "#2FD8FF",
    blast: { radius: 60, dmgMult: 4, push: 35 } },
  vat: { hp: 2, r: 7, scale: 1.2, weight: 1, sprite: "world/prop_chemical_vat", brk: "world/prop_chemical_vat_break", colour: "#7BE84A",
    puddle: { radius: 45, dpsMult: 1.2, dur: 5 } },
  // The Warden's armour plate (warden.js toss): never placed by propSchedule (weight 0); cover that a Warden charge shatters.
  plate: { hp: 4, r: 11, scale: 1.4, weight: 0, sprite: "boss/warden_plate", brk: "boss/warden_plate_break", colour: "#8A93A6" },
  // The Amalgam's egg sac (tentacles.js sacs): never placed by propSchedule; hatches swarmers unless broken first.
  sac: { hp: 2, r: 8, scale: 1.2, weight: 0, sprite: "boss/amalgam_sac", brk: "boss/amalgam_sac_burst", colour: "#9C6FB0" },
  // The Lens's prism crystal (lens.js refract, cage, overload): never placed by propSchedule; bends beams, casts the overload's shadow.
  crystal: { hp: 6, r: 12, scale: 1.3, weight: 0, sprite: "boss/lens_prism_crystal", brk: "boss/lens_prism_crystal_break", colour: "#8FE3FF" },
};
export const PROP_TYPES = Object.keys(PROP_DEFS).filter((t) => PROP_DEFS[t].weight > 0); // the placed types (not the Warden's plate)
const CENTRE_CLEAR = 90, WALL_CLEAR = 30, GAP = 40;
const count = (tier) => 5 + Math.min(3, Math.floor((tier - 1) / 2)); // 5 on floor 1 up to 8 deep down

export function propSchedule(seedKey, tier, arena) {
  const rng = rngFor(seedKey, "props" + tier), out = [];
  const total = PROP_TYPES.reduce((s, t) => s + PROP_DEFS[t].weight, 0);
  for (let tries = 0; out.length < count(tier) && tries < 200; tries++) {
    const x = WALL_CLEAR + rng() * (arena.w - 2 * WALL_CLEAR), y = WALL_CLEAR + rng() * (arena.h - 2 * WALL_CLEAR);
    let r = rng() * total, type = PROP_TYPES[0];
    for (const t of PROP_TYPES) { r -= PROP_DEFS[t].weight; if (r < 0) { type = t; break; } }
    if (M.hypot(x - arena.w / 2, y - arena.h / 2) < CENTRE_CLEAR) continue;
    if (out.some((p) => M.hypot(p.x - x, p.y - y) < GAP)) continue;
    out.push({ type, x: Math.round(x), y: Math.round(y) });
  }
  return out;
}
