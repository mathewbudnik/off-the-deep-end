// Own file: it loads diver_<dir>_* sheets into the module-level sheet cache, which would change what other hero tests draw.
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

test("the body shows the drawn direction for the aim, mirrored for the left three (M-1)", async (t) => {
  await load(t, ["s", "se", "e", "n"].flatMap((d) => [sheet(`hero/diver_${d}_idle.png`), sheet(`hero/diver_${d}_run.png`, 8)]));
  // Straight up or down stays side-on (playtest 2026-11-19): the front and back poses held the side-view gun on end.
  const cases = [[[0, 1], "hero/diver_se_idle", false], [[1, 0], "hero/diver_e_idle", false], [[-1, 0], "hero/diver_e_idle", true],
    [[0.7, 0.7], "hero/diver_se_idle", false], [[-0.7, 0.7], "hero/diver_se_idle", true], [[0, -1], "hero/diver_se_idle", false]];
  for (const [facing, name, flip] of cases) {
    const ctx = canvas(); drawHero(ctx, world(facing));
    assert.deepEqual(bodies(ctx)[0], { src: name, flip }, String(facing));
  }
  const runner = canvas(); drawHero(runner, world([1, 0], { player: { x: 100, y: 200, hp: 5, hurtT: Infinity, moving: true, backpedaling: false } }));
  assert.equal(bodies(runner)[0].src, "hero/diver_e_run", "walking plays the run");
});

test("a direction not drawn yet borrows its neighbour: ne shows se until D-3 lands", async (t) => {
  await load(t, [sheet("hero/diver_se_idle.png"), sheet("hero/diver_e_idle.png")]);
  const ctx = canvas(); drawHero(ctx, world([0.7, -0.7]));
  assert.equal(bodies(ctx)[0].src, "hero/diver_se_idle");
});

test("facing is render state: drawing never changes the sim's exact aim, and it turns through octants over time (M-2)", () => {
  const w = world([0, 1]); Object.freeze(w.facing);
  const a = heroFacing(w);
  assert.equal(a.octant, "se", "straight down keeps the side it starts on");
  w.facing = [0, -1];
  const seen = new Set();
  for (let i = 0; i < 20; i++) { w.t += 0.045; seen.add(heroFacing(w).octant); }
  assert.ok(seen.has("ne") && seen.size >= 3 && !seen.has("n") && !seen.has("s"), [...seen].join(","));
});

test("facing away (n, ne, nw), the gun is drawn behind the body", async (t) => {
  await load(t, [sheet("hero/diver_n_idle.png"), sheet("hero/diver_s_idle.png"), { file: "hero/hero_weapon_plasma_pistol.png", frameW: 44, frameH: 24, frames: 1, anchor: [12, 12], slots: [] }]);
  const shot = { shotSpec: { gun: { sprite: "hero/hero_weapon_plasma_pistol", tip: [43, 12] } } };
  const order = (facing) => { const ctx = canvas(); drawHero(ctx, world(facing, shot)); return ctx.images.map((i) => i.src.startsWith("hero/diver_") ? "body" : i.src.includes("weapon") ? "gun" : "other").filter((x) => x !== "other"); };
  assert.deepEqual(order([0, -1]), ["gun", "body"]);
  assert.deepEqual(order([0, 1]), ["body", "gun"]);
});

test("a diver sheet only shows in play once approved: a fresh drop never replaces the diver unreviewed", async (t) => {
  await load(t, [sheet("hero/diver_e_idle.png", 6, false), sheet("hero/diver_s_idle.png", 6, true)]);
  const east = canvas(); drawHero(east, world([1, 0]));
  assert.ok(!bodies(east).some((b) => b.src === "hero/diver_e_idle"), "the unapproved e sheet never draws (an approved neighbour or today's sheet does)");
  const south = canvas(); drawHero(south, world([0, 1]));
  assert.ok(bodies(south).length && !bodies(south).some((b) => b.src === "hero/diver_e_idle"));
});

test("an up or down aim keeps the side it came from and never shows the front or back pose (playtest 2026-11-19)", () => {
  const w = world([-1, 0.05]);
  for (let i = 0; i < 30; i++) { w.t += 0.05; heroFacing(w); }
  w.facing = [0.05, 1]; // straight down, a hair right of vertical: still the left side
  let f; for (let i = 0; i < 30; i++) { w.t += 0.05; f = heroFacing(w); }
  assert.equal(f.octant, "sw");
  w.facing = [0.5, 0.86]; // well past vertical: switches side
  for (let i = 0; i < 30; i++) { w.t += 0.05; f = heroFacing(w); }
  assert.equal(f.octant, "se");
});
