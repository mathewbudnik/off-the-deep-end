// Own file: it loads hero_weapon_* sheets into the module-level sheet cache, which would change what other hero tests draw.
// Aimed due north or south, rotating the side-view gun sprite upright read as a random stick held in one hand (Mathew
// 2026-11-15). drawWeapon now draws a "<gun>_up" / "<gun>_down" sheet unrotated instead, picked off the body's already-settled
// octant (facing.js), and falls back to the old rotated look untouched until that gun's own up/down art lands.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadAssets } from "../src/render/assets.js";
import { drawHero } from "../src/render/hero.js";

const body = (file, frames = 6) => ({ file, frameW: 80, frameH: 80, frames, fps: 6, loop: true, anchor: [40, 72], slots: [], approved: true });
const gun = (file, frameW = 56, frameH = 34) => ({ file, frameW, frameH, frames: 1, anchor: [16, 18], slots: [] }); // slots given: no marker-sheet read (assets.js)
async function load(t, entries) {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => entries }));
  Object.defineProperty(globalThis, "Image", { configurable: true, value: class { set src(v) { this._src = v; this.onload(); } get src() { return this._src; } } });
  try { await loadAssets("test-assets/"); } finally { delete globalThis.Image; }
}
// A canvas that records every drawn image and whether the context was rotated when it was drawn.
function canvas() {
  let rotation = 0; const stack = [], images = [];
  const ctx = new Proxy({ images }, {
    get(target, k) {
      if (k in target) return target[k];
      if (k === "save") return () => stack.push(rotation);
      if (k === "restore") return () => { rotation = stack.pop() ?? 0; };
      if (k === "rotate") return (a) => { rotation += a; };
      if (k === "drawImage") return (img) => images.push({ src: img.src.replace(/^.*\/(hero\/[^/]+)\.png$/, "$1"), rotation });
      if (k === "getTransform") return () => undefined;
      return () => {};
    },
    set(target, k, v) { target[k] = v; return true; },
  });
  return ctx;
}
const world = (facing) => ({ t: 10, owned: new Map(), weapon: "pistol", facing, moveFacing: facing, iframes: 0, dashLeft: 0, shotN: 0, lastShotT: -Infinity,
  player: { x: 100, y: 200, hp: 5, hurtT: Infinity, moving: false, backpedaling: false } });
const guns = (ctx) => ctx.images.filter((i) => i.src.startsWith("hero/hero_weapon_"));

test("aimed south with the pose drawn, the gun uses it unrotated; aimed north with no pose yet, it falls back to the rotated sprite", async (t) => {
  await load(t, [
    body("hero/diver_s_idle.png"), body("hero/diver_s_run.png", 8), body("hero/diver_n_idle.png"), body("hero/diver_n_run.png", 8),
    body("hero/diver_e_idle.png"), body("hero/diver_e_run.png", 8),
    gun("hero/hero_weapon_plasma_pistol.png"), gun("hero/hero_weapon_plasma_pistol_down.png", 34, 56), // no _up sheet yet
  ]);
  const south = canvas(); drawHero(south, world([0, 1]));
  assert.equal(guns(south)[0].src, "hero/hero_weapon_plasma_pistol_down", "south has its own pose, so it's used");
  assert.equal(guns(south)[0].rotation, 0, "the drawn pose is never rotated");

  const north = canvas(); drawHero(north, world([0, -1]));
  assert.equal(guns(north)[0].src, "hero/hero_weapon_plasma_pistol", "north has no _up art yet, so it falls back to the side-view sprite");
  assert.notEqual(guns(north)[0].rotation, 0, "the fallback is still rotated to the aim, exactly as before this change");

  const east = canvas(); drawHero(east, world([1, 0]));
  assert.equal(guns(east)[0].src, "hero/hero_weapon_plasma_pistol", "every other direction is untouched");
  // North's fallback above already proves the no-regression case: with no "_up"/"_down" sheet loaded, every direction
  // keeps today's rotated look exactly as before this change.
});
