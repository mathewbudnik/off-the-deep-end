// Follow camera: centre (x, y) in arena units, leading the swim direction, smoothed, clamped so the view stays inside the arena.
// A view is { scale, cw, ch }: canvas pixels per arena unit and the canvas size in pixels. Visual only.
import { ARENA, VIEW, VIEW_MAX, LOOK_AHEAD } from "../world.js";

export { VIEW_MAX, LOOK_AHEAD };
export const CAM_SMOOTH = 16; // firm follow: the diver, not the camera, owns the motion

// Pixels per arena unit: about VIEW across a phone, never showing more than VIEW_MAX.
export function viewScale(cw, ch) {
  return Math.max(cw / VIEW_MAX.w, ch / VIEW_MAX.h, Math.min(cw / VIEW.w, ch / VIEW.h));
}

// Canvas pixels per CSS pixel. Sprites are 2 art px per unit, so drawing finer than MAX_PX_PER_UNIT adds pixels, not detail;
// the browser upscales the canvas (image-rendering: pixelated). On a big hi-dpi window this draws several times fewer pixels.
export const MAX_PX_PER_UNIT = 3;
export function canvasRatio(cssW, cssH, deviceRatio = 1) {
  return Math.max(0.5, Math.min(deviceRatio, 2, MAX_PX_PER_UNIT / viewScale(cssW, cssH)));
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
