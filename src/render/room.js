// src/render/room.js
// Slice V1: The Living Station Room (Depth 1).
// Assembles the complete modular room kit (docs/2026-11-18-visual-overhaul-plan.md):
// 1. Flooded Deck Floor: Submerged dark teal plates with structural iron drainage grates
// 2. Back Wall (North Perimeter): Heavy blast door with hazard signage, diagnostic CRT terminals, conduit pipes, riveted bulkheads
// 3. Side Walls (West & East Boundaries): Vertical conduit strips and drain alcoves
// 4. Front Lip Rail (South Perimeter): Catwalk rim and floor drop shadow
// 5. Environmental Dressing: Seeded cable bundles, dented canisters, cargo crates, and bioluminescent cyan fungus clusters

import { ARENA } from "../world.js";
import { hash, mulberry } from "../rng.js";
import { drawSprite, getSheet, SPRITE_K } from "./assets.js";

const W = ARENA.w, H = ARENA.h; // 450 x 800
const TILE = 16;
const COLS = Math.ceil(W / TILE); // 29
const ROWS = Math.ceil(H / TILE); // 50

export function paintRoom(g, seedKey, tier = 1) {
  // Slice V1 applies specifically to Depth 1 (Station Research Sector)
  if (tier !== 1) return false;
  if (!getSheet("world/room/wall_panel_01")) return false;

  const seed = typeof seedKey === "string" ? hash(seedKey + "|room|" + tier) : (seedKey || 1);
  const rng = mulberry(seed);

  // 1. FLOODED DECK FLOOR
  // Tile submerged plates across the arena
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cx = x * TILE + TILE / 2;
      const cy = y * TILE + TILE / 2;
      
      // Central structural drainage canal at col 14 (x ~ 232)
      // and horizontal bay drainage seams at rows 16 & 33
      const isDrainCanal = (x === 14) || ((y === 16 || y === 33) && x > 2 && x < COLS - 3);
      const sheet = isDrainCanal ? "world/room/floor_drain_grate" : "world/room/floor_submerged_plate";
      drawSprite(g, sheet, 0, cx, cy);
    }
  }

  // 2. BACK WALL (NORTH PERIMETER: y = 0 to 32)
  // Wall modules have frameH = 64 (32 arena units at SPRITE_K = 0.5), anchor [w/2, 64] -> placed at wallY = 32
  const wallY = 32;

  // Center: Heavy Blast Door (32 units wide) at x = 225
  drawSprite(g, "world/room/wall_blast_door", 0, W / 2, wallY);
  // Overhead hazard warning plate
  drawSprite(g, "world/room/wall_sign_hazard", 0, W / 2, 11);

  // Left Section (x: 0 to 209)
  drawSprite(g, "world/room/wall_pipe_vertical", 0, 8, wallY);
  drawSprite(g, "world/room/wall_panel_01", 0, 28, wallY);
  drawSprite(g, "world/room/wall_terminal_01", 0, 52, wallY);
  drawSprite(g, "world/room/wall_panel_02", 0, 76, wallY);
  drawSprite(g, "world/room/wall_pipe_junction", 0, 98, wallY);
  drawSprite(g, "world/room/wall_panel_03", 0, 120, wallY);
  drawSprite(g, "world/room/wall_terminal_02", 0, 145, wallY);
  drawSprite(g, "world/room/wall_panel_01", 0, 170, wallY);
  drawSprite(g, "world/room/wall_panel_02", 0, 194, wallY);

  // Right Section (x: 241 to 450)
  drawSprite(g, "world/room/wall_panel_02", 0, 256, wallY);
  drawSprite(g, "world/room/wall_panel_03", 0, 280, wallY);
  drawSprite(g, "world/room/wall_terminal_03", 0, 304, wallY);
  drawSprite(g, "world/room/wall_panel_01", 0, 328, wallY);
  drawSprite(g, "world/room/wall_pipe_junction", 0, 350, wallY);
  drawSprite(g, "world/room/wall_panel_02", 0, 372, wallY);
  drawSprite(g, "world/room/wall_terminal_01", 0, 396, wallY);
  drawSprite(g, "world/room/wall_panel_03", 0, 420, wallY);
  drawSprite(g, "world/room/wall_pipe_vertical", 0, 442, wallY);

  // 3. SIDE WALL STRIPS (WEST & EAST BOUNDARIES)
  // wall_side_strip_a and wall_side_strip_b are 24x64 px (12x32 units), anchor [12, 64]
  let sideIdx = 0;
  for (let sy = 64; sy <= H - 10; sy += 32) {
    const leftSheet = (sideIdx % 2 === 0) ? "world/room/wall_side_strip_a" : "world/room/wall_side_strip_b";
    const rightSheet = (sideIdx % 2 === 0) ? "world/room/wall_side_strip_b" : "world/room/wall_side_strip_a";
    drawSprite(g, leftSheet, 0, 6, sy);
    drawSprite(g, rightSheet, 0, W - 6, sy, { flip: true });
    sideIdx++;
  }

  // 4. FRONT LIP RAIL (SOUTH PERIMETER: y = H)
  // front_lip_rail is 96x20 px (48x10 units), anchor [48, 20]
  for (let fx = 24; fx <= W + 24; fx += 48) {
    drawSprite(g, "world/room/front_lip_rail", 0, fx, H);
  }

  // 5. ENVIRONMENTAL DRESSINGS & PROPS
  // Deterministic placement hugging perimeter walls and bay seams
  drawSprite(g, "world/room/prop_cable_bundle", 0, 24, 76);
  drawSprite(g, "world/room/prop_cable_bundle", 0, W - 24, 76, { flip: true });
  if (rng() < 0.6) drawSprite(g, "world/room/prop_cable_bundle", 0, 22, 290);

  drawSprite(g, "world/room/prop_canister_hazard", 0, 20, 190);
  drawSprite(g, "world/room/prop_canister_hazard", 0, W - 22, 450);

  drawSprite(g, "world/room/prop_crate_broken_01", 0, 30, 380);
  drawSprite(g, "world/room/prop_crate_broken_02", 0, W - 32, 220);
  if (rng() < 0.7) drawSprite(g, "world/room/prop_crate_broken_01", 0, W - 28, 620);
  if (rng() < 0.5) drawSprite(g, "world/room/prop_crate_broken_02", 0, 26, 540);

  drawSprite(g, "world/room/prop_fungus_cluster_01", 0, 18, 130);
  drawSprite(g, "world/room/prop_fungus_cluster_02", 0, W - 20, 330);
  drawSprite(g, "world/room/prop_fungus_cluster_03", 0, 22, 460);
  drawSprite(g, "world/room/prop_fungus_cluster_01", 0, W - 20, 520);
  drawSprite(g, "world/room/prop_fungus_cluster_02", 0, 20, 680);
  drawSprite(g, "world/room/prop_fungus_cluster_03", 0, W - 22, 710);

  return true;
}
