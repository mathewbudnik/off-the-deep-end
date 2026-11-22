// Follow camera: centre (x, y) in arena units, leading the swim direction, smoothed, clamped so the view stays inside the arena.
// A view is { scale, cw, ch }: canvas pixels per arena unit and the canvas size in pixels. Visual only.
import { ARENA, VIEW, VIEW_MAX, LOOK_AHEAD } from "../world.js";

export { VIEW_MAX, LOOK_AHEAD };
export const CAM_SMOOTH = 16; // firm follow: the diver, not the camera, owns the motion

// Pixels per arena unit: about VIEW across a phone, never showing more than VIEW_MAX.
export function viewScale(cw, ch) {
  return Math.max(cw / VIEW_MAX.w, ch / VIEW_MAX.h, Math.min(cw / VIEW.w, ch / VIEW.h));
}

// Canvas pixels per CSS pixel. Sprites are 2 art px per unit, so the canvas draws a whole number of pixels per art pixel or none
// at all: 4 px per unit (each art pixel exactly 2x2) when the screen has at least that many device pixels per unit, else the
// screen's own density (1:1 with the device, one resample only). The old cap of 3 px per unit put each art pixel on 1.5 canvas
// pixels, which the browser stretched again, so pixels came out 1 to 4 device pixels wide (diver critique 2026-11-21: "muddy").
// Drawing finer than MAX_PX_PER_UNIT adds pixels, not detail; the browser upscales the rest (image-rendering: pixelated).
export const MAX_PX_PER_UNIT = 4;
export function canvasRatio(cssW, cssH, deviceRatio = 1) {
  const css = viewScale(cssW, cssH), device = css * deviceRatio;
  const target = device >= MAX_PX_PER_UNIT ? MAX_PX_PER_UNIT : device;
  return Math.max(0.5, target / css);
}

// The canvas scale snapped to a whole number of canvas pixels per art pixel (an even number per unit) when it is within 2% of
// one, so the canvas size's rounding can't turn 2 px per art pixel into 1.999 and drop a column of pixels.
export function crispScale(s) {
  const even = 2 * Math.round(s / 2);
  return even > 0 && Math.abs(s - even) <= 0.02 * even ? even : s;
}

export const createCamera =(world) => ({ x: world.player.x, y: world.player.y });

// Keeps the visible span inside the arena on one axis, letting it run `before` units past the near edge; centres on the arena
// when the span covers it.
const clampAxis = (c, half, size, before = 0) => (half * 2 >= size ? size / 2 : Math.min(size - half, Math.max(half - before, c)));

// The top HUD (countdown bar, depth and timer, hearts, item slots) fills HUD units 0 to HUD_BAND below the safe-area inset. The
// camera may look that far above the arena so the top wall, where pods breach, sits below the HUD instead of under it.
export const HUD_BAND = 96; // the corner panels (hud-panels.js PANEL_BOTTOM) plus a little air
const hudTop = (view) => (view.hud ? (view.hud.oy + HUD_BAND * view.hud.scale) / view.scale : 0);

export function updateCamera(cam, world, dt, view) {
  const p = world.player, lead = p.moving ? LOOK_AHEAD * VIEW.w : 0;
  const tx = p.x + world.moveFacing[0] * lead, ty = p.y + world.moveFacing[1] * lead;
  const k = 1 - Math.exp(-CAM_SMOOTH * Math.max(0, dt));
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.x = clampAxis(cam.x, view.cw / view.scale / 2, ARENA.w);
  cam.y = clampAxis(cam.y, view.ch / view.scale / 2, ARENA.h, hudTop(view));
  return cam;
}

export const worldToScreen = (view, cam, x, y) => ({ x: view.cw / 2 + (x - cam.x) * view.scale, y: view.ch / 2 + (y - cam.y) * view.scale });
