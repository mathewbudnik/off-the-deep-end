// Own file: the east-only diver loads into the module-level sheet cache, which would change what other hero tests draw.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadAssets } from "../src/render/assets.js";
import { drawHero, heroFacing } from "../src/render/hero.js";

const sheet = (file, frames = 6, approved = true) => ({ file, frameW: 80, frameH: 80, frames, fps: 6, loop: true, anchor: [40, 72], slots: [], approved }); // slots given: no marker-sheet read
async function load(t, entries) {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => entries }));
  Object.defineProperty(globalThis, "Image", { configurable: true, value: class { set src(v) { this._src = v; this.onload(); } get src() { return this._src; } } });
  try { await loadAssets("test-assets/"); } finally { delete globalThis.Image; }
}
// A canvas that records each drawn image and whether it was mirrored.
function canvas() {
  let flip = false; const stack = [], images = [];
  const ctx = new Proxy({ images }, {
    get(target, k) {
      if (k in target) return target[k];
      if (k === "save") return () => stack.push(flip);
      if (k === "restore") return () => { flip = stack.pop() ?? false; };
      if (k === "scale") return (x) => { if (x < 0) flip = !flip; };
      if (k === "drawImage") return (img) => images.push({ src: img.src.replace(/^.*\/(hero\/[^/]+)\.png$/, "$1"), flip });
      if (k === "getTransform") return () => undefined;
      return () => {};
    },
    set(target, k, v) { target[k] = v; return true; },
  });
  return ctx;
}
const world = (facing, extra = {}) => ({ t: 10, owned: new Map(), weapon: "pistol", facing, moveFacing: facing, iframes: 0, dashLeft: 0, shotN: 0, lastShotT: -Infinity,
  player: { x: 100, y: 200, hp: 5, hurtT: Infinity, moving: false, backpedaling: false }, ...extra });
const bodies = (ctx) => ctx.images.filter((i) => i.src.startsWith("hero/diver_"));

test("with only the east diver drawn, every aim shows it (mirrored to the left)", async (t) => {
  await load(t, [sheet("hero/diver_e_idle.png", 4), sheet("hero/diver_e_run.png", 8)]);
  const cases = [[[1, 0], false], [[-1, 0], true], [[0, 1], false], [[0, -1], false], [[0.7, 0.7], false], [[-0.7, -0.7], true]];
  for (const [facing, flip] of cases) {
    const ctx = canvas(); drawHero(ctx, world(facing));
    assert.deepEqual(bodies(ctx)[0], { src: "hero/diver_e_idle", flip }, String(facing));
  }
});
