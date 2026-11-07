// Perimeter: Wide-screen PC side scenes and external hull atmosphere (C-06).
// Draws the station pressure hull from the outside (A-18) in the dark void bands
// beside the arena on wide displays, plus the drifting strain silhouette (A-19)
// foreshadowing the boss in depths 2-5.

import { ARENA } from "../world.js";
import { deckTier } from "./fx.js";
import { drawSprite, getSheet, SPRITE_K } from "./assets.js";

export function drawPerimeter(ctx, world, view, cam) {
  const shHull = getSheet("world/hull_exterior");
  if (!shHull) return;

  const s = view.scale;
  // Left arena edge in screen pixels: view.cw / 2 - cam.x * s
  const screenLeftEdge = view.cw / 2 - cam.x * s;
  const screenRightEdge = screenLeftEdge + ARENA.w * s;

  // Only draw if there is space visible outside the arena
  const hasLeftMargin = screenLeftEdge > 0;
  const hasRightMargin = screenRightEdge < view.cw;
  if (!hasLeftMargin && !hasRightMargin) return;

  const t = world ? world.t : 0;
  const tier = (world && deckTier(world)) || 1;

  ctx.save();
  // 1. Draw Left Side Scene
  if (hasLeftMargin) {
    ctx.save();
    // Clip to left letterbox region
    ctx.beginPath();
    ctx.rect(0, 0, screenLeftEdge, view.ch);
    ctx.clip();

    // Align hull exterior vertically with camera y
    // hull_exterior is 360 x 1000 px, 180 x 500 arena units at SPRITE_K = 0.5
    const hullArenaW = shHull.frameW * SPRITE_K; // 180
    const hullArenaH = shHull.frameH * SPRITE_K; // 500

    ctx.setTransform(s, 0, 0, s, screenLeftEdge, view.ch / 2 - (cam.y % hullArenaH) * s);
    // Draw mirrored / right-aligned against the arena wall
    ctx.scale(-1, 1);
    for (let cy = -hullArenaH; cy <= ARENA.h + hullArenaH; cy += hullArenaH) {
      drawSprite(ctx, "world/hull_exterior", 0, hullArenaW / 2, cy + hullArenaH / 2);
    }

    // Drifting strain silhouette outside portholes on depths 2-5
    if (tier >= 2 && tier <= 5) {
      drawStrainShadow(ctx, t, hullArenaW, tier, -1);
    }
    ctx.restore();
  }

  // 2. Draw Right Side Scene
  if (hasRightMargin) {
    ctx.save();
    // Clip to right letterbox region
    ctx.beginPath();
    ctx.rect(screenRightEdge, 0, view.cw - screenRightEdge, view.ch);
    ctx.clip();

    const hullArenaW = shHull.frameW * SPRITE_K;
    const hullArenaH = shHull.frameH * SPRITE_K;

    ctx.setTransform(s, 0, 0, s, screenRightEdge, view.ch / 2 - (cam.y % hullArenaH) * s);
    for (let cy = -hullArenaH; cy <= ARENA.h + hullArenaH; cy += hullArenaH) {
      drawSprite(ctx, "world/hull_exterior", 0, hullArenaW / 2, cy + hullArenaH / 2);
    }

    if (tier >= 2 && tier <= 5) {
      drawStrainShadow(ctx, t, hullArenaW, tier, 1);
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawStrainShadow(ctx, t, hullW, tier, dir) {
  const shStrain = getSheet("world/strain_silhouette");
  if (!shStrain) return;

  // Silhouette drifts past every ~45 seconds
  const period = 45;
  const cycle = (t + tier * 11) % period;
  if (cycle > 12) return; // Only swims across for 12 seconds per cycle

  const progress = cycle / 12.0; // 0 to 1
  const frame = Math.floor(t * (shStrain.fps || 4)) % shStrain.frames;

  // Swims through the dark ocean outside the hull
  const swimX = (hullW * 0.45) + (progress - 0.5) * hullW * 0.8 * dir;
  const swimY = 250 + Math.sin(progress * Math.PI * 2) * 40;

  ctx.save();
  ctx.globalAlpha = 0.55; // Dim silhouette in dark abyssal water
  if (dir < 0) ctx.scale(-1, 1);
  drawSprite(ctx, "world/strain_silhouette", frame, dir < 0 ? -swimX : swimX, swimY);
  ctx.restore();
}
