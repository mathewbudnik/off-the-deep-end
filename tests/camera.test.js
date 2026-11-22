import { test } from "node:test";
import assert from "node:assert/strict";
import { ARENA, VIEW } from "../src/world.js";
import { VIEW_MAX, HUD_BAND, createCamera, updateCamera, viewScale, worldToScreen } from "../src/render/camera.js";
import { computeView } from "../src/render/draw.js";

const phone = () => ({ scale: viewScale(390, 844), cw: 390, ch: 844 });
const fakeWorld = (x, y, moving = false, facing = [0, -1]) => ({ player: { x, y, moving }, moveFacing: facing });
const visible = (cam, view) => {
  const hw = view.cw / view.scale / 2, hh = view.ch / view.scale / 2;
  return { left: cam.x - hw, right: cam.x + hw, top: cam.y - hh, bottom: cam.y + hh };
};

test("viewScale on a 390x844 phone shows ~225 units across (zoomed out 2026-11-03: playtesters could not read the fight)", () => {
  const across = 390 / viewScale(390, 844);
  assert.ok(across >= 220 && across <= 230, String(across));
});

test("viewScale on 1440x900 never shows more than VIEW_MAX", () => {
  const s = viewScale(1440, 900);
  assert.ok(1440 / s <= VIEW_MAX.w + 1e-9 && 900 / s <= VIEW_MAX.h + 1e-9);
});

test("viewScale on 320x568 shows at most VIEW_MAX", () => {
  const s = viewScale(320, 568);
  assert.ok(320 / s <= VIEW_MAX.w + 1e-9 && 568 / s <= VIEW_MAX.h + 1e-9);
});

test("createCamera centres on the player", () => {
  assert.deepEqual(createCamera(fakeWorld(100, 200)), { x: 100, y: 200 });
});

test("updateCamera clamps inside the arena with the player in a corner", () => {
  const w = fakeWorld(0, 0), view = phone(), cam = createCamera(w);
  updateCamera(cam, w, 1 / 60, view);
  const r = visible(cam, view);
  assert.ok(r.left >= 0 && r.top >= 0, JSON.stringify(r));
  const far = fakeWorld(ARENA.w, ARENA.h), c2 = createCamera(far);
  updateCamera(c2, far, 1 / 60, view);
  const r2 = visible(c2, view);
  assert.ok(r2.right <= ARENA.w + 1e-9 && r2.bottom <= ARENA.h + 1e-9, JSON.stringify(r2));
});

test("updateCamera keeps the top wall below the HUD band, and the bottom edge flush", () => {
  const view = computeView(390, 844, 30), top = createCamera(fakeWorld(ARENA.w / 2, 0));
  updateCamera(top, fakeWorld(ARENA.w / 2, 0), 1 / 60, view);
  const wallY = worldToScreen(view, top, 0, 0).y;
  assert.ok(Math.abs(wallY - (30 + HUD_BAND * view.hud.scale)) < 1e-6, String(wallY)); // just under the inset and the HUD
  const low = createCamera(fakeWorld(ARENA.w / 2, ARENA.h));
  updateCamera(low, fakeWorld(ARENA.w / 2, ARENA.h), 1 / 60, view);
  assert.ok(Math.abs(worldToScreen(view, low, 0, ARENA.h).y - 844) < 1e-6);
});

test("updateCamera centres on the arena on an axis the view covers", () => {
  const w = fakeWorld(10, 10), view = { scale: 1, cw: 600, ch: 900 }, cam = createCamera(w);
  updateCamera(cam, w, 1 / 60, view);
  assert.deepEqual(cam, { x: ARENA.w / 2, y: ARENA.h / 2 });
});

test("updateCamera leads in the swim direction", () => {
  const w = fakeWorld(ARENA.w / 2, ARENA.h / 2, true, [1, 0]), view = phone(), cam = createCamera(w);
  for (let i = 0; i < 120; i++) updateCamera(cam, w, 1 / 60, view);
  assert.ok(cam.x > w.player.x + 0.04 * VIEW.w, String(cam.x)); // a small lead (LOOK_AHEAD 0.06)
});

test("updateCamera is still when the player is still", () => {
  const w = fakeWorld(ARENA.w / 2, ARENA.h / 2, true, [1, 0]), view = phone(), cam = createCamera(w);
  for (let i = 0; i < 120; i++) updateCamera(cam, w, 1 / 60, view);
  w.player.moving = false;
  for (let i = 0; i < 600; i++) updateCamera(cam, w, 1 / 60, view);
  const at = { ...cam };
  for (let i = 0; i < 60; i++) updateCamera(cam, w, 1 / 60, view);
  assert.ok(Math.abs(cam.x - at.x) < 1e-6 && Math.abs(cam.y - at.y) < 1e-6);
});

test("worldToScreen puts the camera centre at the canvas centre", () => {
  const view = phone(), cam = { x: 200, y: 300 };
  assert.deepEqual(worldToScreen(view, cam, 200, 300), { x: 195, y: 422 });
  const p = worldToScreen(view, cam, 210, 300);
  assert.ok(Math.abs(p.x - (195 + 10 * view.scale)) < 1e-9);
});

test("the camera settles on the diver within a quarter second of stopping (playtest: movement felt like sliding)", () => {
  const view = phone();
  const w = fakeWorld(ARENA.w / 2 - 100, ARENA.h / 2, true, [1, 0]); // far enough from the wall that the arena clamp never holds the camera back
  const cam = createCamera(w);
  for (let i = 0; i < 60; i++) { w.player.x += 2; updateCamera(cam, w, 1 / 60, view); }
  w.player.moving = false;
  for (let i = 0; i < 15; i++) updateCamera(cam, w, 1 / 60, view);
  assert.ok(Math.abs(cam.x - w.player.x) < 3, `camera ${cam.x.toFixed(1)} vs diver ${w.player.x}`);
});

import { canvasRatio, crispScale, MAX_PX_PER_UNIT } from "../src/render/camera.js";
test("canvasRatio never draws finer than MAX_PX_PER_UNIT canvas px per world unit", () => {
  const big = canvasRatio(1800, 1100, 2), scale = viewScale(1800 * big, 1100 * big);
  assert.ok(scale <= MAX_PX_PER_UNIT + 1e-9, `big hi-dpi window: ratio ${big}, ${scale} px/unit`);
  assert.equal(canvasRatio(200, 360, 1), 1); // a small window keeps its own ratio
  assert.equal(canvasRatio(8000, 8000, 1), 0.5); // never below half
});

// Diver critique 2026-11-21: at 3 px per unit each art pixel (2 per unit) sat on 1.5 canvas pixels, then the browser stretched
// the canvas again, so pixels came out 1 to 4 device pixels wide. Now an art pixel is exactly 2x2 canvas pixels, or the canvas
// matches the screen 1:1 so there is only one resample.
test("a sharp phone draws every art pixel as exactly 2x2 canvas pixels", () => {
  for (const [w, h, dpr] of [[390, 844, 3], [375, 812, 3], [430, 932, 3], [1800, 1100, 2]]) {
    const r = canvasRatio(w, h, dpr), view = computeView(Math.round(w * r), Math.round(h * r));
    assert.equal(view.scale, 4, `${w}x${h} @${dpr}: ${view.scale} px/unit`);
  }
});
test("a screen with fewer than 4 device px per unit draws 1:1 with the device, never stretched twice", () => {
  for (const [w, h, dpr] of [[375, 812, 2], [360, 780, 1.5], [390, 844, 1]]) assert.ok(Math.abs(canvasRatio(w, h, dpr) - dpr) < 1e-9, `${w}x${h} @${dpr}`);
});
test("crispScale snaps only when within 2% of a whole number of canvas px per art pixel", () => {
  assert.equal(crispScale(3.997), 4);
  assert.equal(crispScale(4.05), 4);
  assert.equal(crispScale(3.33), 3.33);
  assert.equal(crispScale(5.2), 5.2);
});
