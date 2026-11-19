// Visual overhaul V2 first pass: the flooded-teal floor grade and the diver's light pool.
import test from "node:test";
import assert from "node:assert/strict";
import { drawHeroPool, HERO_POOL } from "../src/render/depth.js";
import { FLOOD_GRADE } from "../src/render/fx.js";

function fakeCtx() {
  const rec = { rects: [], ops: [] };
  const ctx = {
    rec, globalCompositeOperation: "source-over", fillStyle: null,
    save() {}, restore() { this.globalCompositeOperation = "source-over"; },
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect(x, y, w, h) { rec.rects.push({ x, y, w, h }); rec.ops.push(this.globalCompositeOperation); },
  };
  return ctx;
}

test("the diver's light pool is an additive square of HERO_POOL.r around the diver's feet", () => {
  const ctx = fakeCtx();
  drawHeroPool(ctx, { player: { x: 100, y: 200, hp: 3 } });
  assert.equal(ctx.rec.rects.length, 1);
  assert.deepEqual(ctx.rec.ops, ["lighter"]);
  const r = ctx.rec.rects[0];
  assert.equal(r.w, HERO_POOL.r * 2);
  assert.ok(r.x < 100 && r.x + r.w > 100 && r.y < 206 && r.y + r.h > 206);
});

test("no light pool once the diver is down", () => {
  const ctx = fakeCtx();
  drawHeroPool(ctx, { player: { x: 100, y: 200, hp: 0 } });
  assert.equal(ctx.rec.rects.length, 0);
});

test("the flood grade recolours toward teal and only ever darkens", () => {
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r, g, b] = rgb(FLOOD_GRADE.hue);
  assert.ok(g > r && b > r, "a teal hue");
  assert.ok(rgb(FLOOD_GRADE.shade).every((c) => c < 255), "multiply by less than white darkens");
});
