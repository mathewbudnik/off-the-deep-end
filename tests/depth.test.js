import { test } from "node:test";
import assert from "node:assert/strict";
import { depthFor, drawDepth } from "../src/render/depth.js";
import { createWorld } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";

const TABLE = [[1, 0, 0, null], [2, 0.15, 0.1, null], [3, 0.3, 0.2, null], [4, 0.45, 0.3, null], [5, 0.6, 0.2, 140], [6, 0.82, 0, 110]];

test("depthFor returns the table rows exactly", () => {
  for (const [tier, dark, flicker, light] of TABLE) {
    const d = depthFor(tier, false);
    assert.deepEqual([d.dark, d.flicker, d.light], [dark, flicker, light]);
    assert.match(d.tint, /^#[0-9a-f]{6}$/);
  }
  assert.equal(depthFor(1, false).tint, "#123a44");
  assert.equal(depthFor(6, false).tint, "#03080c");
});

test("dark never decreases from tier 1 to 6; endless and tiers above 6 use row 6", () => {
  for (let t = 2; t <= 6; t++) assert.ok(depthFor(t, false).dark >= depthFor(t - 1, false).dark);
  assert.deepEqual(depthFor(2, true), depthFor(6, false));
  assert.deepEqual(depthFor(9, false), depthFor(6, false));
});

function recorder() {
  const fills = [];
  const ctx = new Proxy({ fillRect: () => fills.push(1), createRadialGradient: () => ({ addColorStop() {} }) }, {
    get: (t, k) => (k in t ? t[k] : () => {}), set: () => true,
  });
  return { ctx, fills };
}
const world = (tier, endless = false) => {
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  w.tier = tier; w.endless = endless;
  return w;
};
const view = { scale: 1, cw: 360, ch: 640 };

test("drawDepth fills nothing on tier 1 and one overlay on tier 3 and tier 6", () => {
  for (const [tier, n] of [[1, 0], [3, 1], [6, 1]]) {
    const { ctx, fills } = recorder();
    drawDepth(ctx, world(tier), { x: 225, y: 400 }, view, 1.3);
    assert.equal(fills.length, n, `tier ${tier}`);
  }
});
