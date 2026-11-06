// Procedural Flooded Station Deck Generator
// Generates deterministic modular floor layouts with structural drainage canals,
// conduit runs, heavy plating zones, hazard perimeters, and sparse narrative decals.

import { ARENA } from "../world.js";
import { hash, mulberry } from "../rng.js";
import { drawSprite, getSheet, sheetNames, SPRITE_K } from "./assets.js";

const W = ARENA.w, H = ARENA.h, TILE = 16;
const COLS = Math.ceil(W / TILE), ROWS = Math.ceil(H / TILE); // 50 x 50

export function generateFloorPlan(seedKey, tier = 1, cols = COLS, rows = ROWS) {
  const seed = typeof seedKey === "string" ? hash(seedKey + "|floor|" + tier) : (seedKey || 1);
  const rng = mulberry(seed);
  const r = (a, b) => a + (b - a) * rng();
  const grid = new Array(cols * rows);
  
  // 1. Base Plate Distribution: Sector-specific recipes per depth (C-05)
  const depth = Math.min(6, Math.max(1, tier || 1));
  const sectorFloorMap = {
    1: { clean: "world/floor_d1_clean", line: "world/floor_d1_bayline", plate: "world/floor_d1_plate", landmark: "world/landmark_d1_airlock" },
    2: { clean: "world/floor_d2_worn", line: "world/floor_d2_puddle", plate: "world/floor_d2_plate", landmark: "world/landmark_d2_lockers" },
    3: { clean: "world/floor_d3_plate", line: "world/floor_d3_drain", plate: "world/floor_d3_stain", landmark: "world/landmark_d3_bay04" },
    4: { clean: "world/floor_d4_plate", line: "world/floor_d4_slime", plate: "world/floor_d4_chitin", landmark: "world/landmark_d4_burst_tank" },
    5: { clean: "world/floor_d5_corroded", line: "world/floor_d5_cables", plate: "world/floor_d5_grate", landmark: "world/landmark_d5_reactor" },
    6: { clean: "world/floor_d6_shattered", line: "world/floor_d6_fracture", plate: "world/floor_d6_rock", landmark: "world/landmark_d6_breach" }
  };
  const sec = sectorFloorMap[depth] || sectorFloorMap[1];
  const cleanPlate = getSheet(sec.clean) ? sec.clean : "world/floor_plate_clean";
  const wornPlate = getSheet(sec.plate) ? sec.plate : "world/floor_plate_worn";

  const cleanRatio = Math.max(0.12, 0.85 - (tier - 1) * 0.12);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      grid[y * cols + x] = rng() < cleanRatio ? cleanPlate : wornPlate;
    }
  }

  // 2. Heavy Industrial Diamond Tread Zones (2-4 equipment pad patches)
  const numHeavyZones = 2 + Math.floor(rng() * 3);
  for (let z = 0; z < numHeavyZones; z++) {
    const zx = Math.floor(r(4, cols - 14));
    const zy = Math.floor(r(4, rows - 14));
    const zw = Math.floor(r(5, 10));
    const zh = Math.floor(r(5, 10));
    for (let dy = 0; dy < zh; dy++) {
      for (let dx = 0; dx < zw; dx++) {
        grid[(zy + dy) * cols + (zx + dx)] = "world/floor_plate_heavy";
      }
    }
  }

  // 3. Structural Rivet Seams dividing primary facility bays
  const seamCols = [16, 33];
  const seamRows = [16, 33];
  for (const sc of seamCols) {
    for (let y = 0; y < rows; y++) {
      grid[y * cols + sc] = "world/floor_rivet_seam";
    }
  }
  for (const sr of seamRows) {
    for (let x = 0; x < cols; x++) {
      grid[sr * cols + x] = "world/floor_rivet_seam";
    }
  }

  // 4. Central Drainage Canal (Lit Grates + Sump Drains + Hazard Border)
  const midX = Math.floor(cols / 2);
  const midY = Math.floor(rows / 2);
  const canalType = Math.floor(rng() * 2); // 0: Cross Canal, 1: Dual Axial Trench

  if (canalType === 0) {
    // Cross trench
    for (let y = 2; y < rows - 2; y++) {
      grid[y * cols + midX - 1] = "world/floor_rivet_seam"; // a quiet border: yellow stripes under the fight read as danger
      grid[y * cols + midX] = "world/floor_grate";
      grid[y * cols + midX + 1] = "world/floor_rivet_seam"; // a quiet border: yellow stripes under the fight read as danger
    }
    for (let x = 2; x < cols - 2; x++) {
      grid[(midY - 1) * cols + x] = "world/floor_rivet_seam"; // a quiet border: yellow stripes under the fight read as danger
      grid[midY * cols + x] = "world/floor_grate";
      grid[(midY + 1) * cols + x] = "world/floor_rivet_seam"; // a quiet border: yellow stripes under the fight read as danger
    }
    // High-capacity suction drains at junctions and ends
    grid[midY * cols + midX] = "world/floor_drain";
    grid[8 * cols + midX] = "world/floor_drain";
    grid[(rows - 9) * cols + midX] = "world/floor_drain";
    grid[midY * cols + 8] = "world/floor_drain";
    grid[midY * cols + cols - 9] = "world/floor_drain";
  } else {
    // Dual parallel trenches
    const canalLeft = 14, canalRight = 35;
    for (const cx of [canalLeft, canalRight]) {
      for (let y = 2; y < rows - 2; y++) {
        grid[y * cols + cx - 1] = "world/floor_rivet_seam"; // a quiet border: yellow stripes under the fight read as danger
        grid[y * cols + cx] = "world/floor_grate";
        grid[y * cols + cx + 1] = "world/floor_rivet_seam"; // a quiet border: yellow stripes under the fight read as danger
      }
      grid[8 * cols + cx] = "world/floor_drain";
      grid[midY * cols + cx] = "world/floor_drain";
      grid[(rows - 9) * cols + cx] = "world/floor_drain";
    }
  }

  // 5. Conduit Cable Runs
  const cableY = midY > 20 ? 10 : 38;
  for (let x = 4; x < midX - 2; x++) {
    grid[cableY * cols + x] = "world/floor_cables_straight";
  }
  grid[cableY * cols + 4] = "world/floor_cables_corner";

  // 6. Toxic / Biological Seepage Cracks (Tiers 3+)
  if (tier >= 3) {
    const numCracks = Math.min(24, tier * 3);
    for (let c = 0; c < numCracks; c++) {
      const cx = Math.floor(r(2, cols - 3));
      const cy = Math.floor(r(2, rows - 3));
      const idx = cy * cols + cx;
      if (grid[idx] === "world/floor_plate_worn" || grid[idx] === "world/floor_plate_clean") {
        grid[idx] = "world/floor_cracked_seep";
      }
    }
  }

  // 7. Sparse Narrative Decals & Sector Landmark (Placed on solid plates, away from trenches)
  const decals = [];

  // Place depth-specific landmark at a corner/wall away from middle third
  if (getSheet(sec.landmark)) {
    const corners = [
      { x: 56, y: 56 },
      { x: W - 56, y: 56 },
      { x: 56, y: H - 56 },
      { x: W - 56, y: H - 56 }
    ];
    const c = corners[Math.floor(rng() * corners.length)];
    decals.push({ name: sec.landmark, x: c.x, y: c.y });
  }

  const decalPool = [
    "world/decal_sector4",
    "world/decal_scorch",
    "world/decal_puddle_sheen",
    "world/decal_broken_light",
    "world/decal_kelp_grate"
  ];
  const numDecals = 4 + Math.floor(rng() * 4);
  for (let d = 0; d < numDecals; d++) {
    const dx = Math.floor(r(64, W - 64));
    const dy = Math.floor(r(64, H - 64));
    const gx = Math.floor(dx / TILE);
    const gy = Math.floor(dy / TILE);
    const tile = grid[gy * cols + gx];
    // Only place decals on plate surfaces
    if (!tile || tile.includes("plate")) {
      const name = decalPool[Math.floor(rng() * decalPool.length)];
      decals.push({ name, x: dx, y: dy });
    }
  }

  return { grid, decals };
}

// Paints the procedural floor and decals into the canvas context
export function paintProceduralDeck(g, seedKey, tier) {
  const plan = generateFloorPlan(seedKey, tier);
  const floors = sheetNames("world/floor_");
  if (!floors.length) return false;

  // Fallback map if any tile sheet is missing
  const fallback = floors.find((n) => n.includes("plate_clean")) || floors[0];

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const tileName = plan.grid[y * COLS + x];
      const sheet = getSheet(tileName) ? tileName : fallback;
      drawSprite(g, sheet, 0, x * TILE + TILE / 2, y * TILE + TILE / 2);
    }
  }

  // Paint rare narrative decals
  for (const d of plan.decals) {
    if (getSheet(d.name)) {
      drawSprite(g, d.name, 0, d.x, d.y);
    }
  }

  return true;
}

// Seamless underwater caustics overlay (4 frames, 128x128)
export function drawCaustics(ctx, fx, rect) {
  const sh = getSheet("world/caustics");
  if (!sh) return;
  const frame = Math.floor(fx.t * (sh.fps || 6)) % sh.frames;
  const k = SPRITE_K; // 0.5 -> 64 arena units per 128px tile
  const size = sh.frameW * k; // 64

  const x0 = Math.max(0, Math.floor(rect ? rect.x0 : 0));
  const y0 = Math.max(0, Math.floor(rect ? rect.y0 : 0));
  const x1 = Math.min(W, Math.ceil(rect ? rect.x1 : W));
  const y1 = Math.min(H, Math.ceil(rect ? rect.y1 : H));

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.22; // subtle, living underwater caustic shimmer

  const startX = Math.floor(x0 / size) * size;
  const startY = Math.floor(y0 / size) * size;

  for (let y = startY; y < y1; y += size) {
    for (let x = startX; x < x1; x += size) {
      drawSprite(ctx, "world/caustics", frame, x + size / 2, y + size / 2);
    }
  }
  ctx.restore();
}
