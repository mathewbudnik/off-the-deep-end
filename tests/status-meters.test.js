// The status meter bars under enemies (render/draw.js drawMeters).
import { test } from "node:test";
import assert from "node:assert/strict";
import { drawMeters, showsMeter } from "../src/render/draw.js";

// Elden Ring shows buildup only on the locked-on enemy: here the auto-aim target and the boss. Grunts stay bare.
test("only the aim target and the boss show a status meter", () => {
  const world = { aimId: 7 };
  assert.equal(showsMeter(world, { id: 7 }), true);
  assert.equal(showsMeter(world, { id: 8 }), false);
  assert.equal(showsMeter(world, { id: 9, boss: {} }), true);
  assert.equal(showsMeter({ aimId: null }, { id: 7 }), false);
});
import { PALETTE } from "../src/render/palette.js";

const rec = () => {
  const bars = [];
  const ctx = { fillStyle: "", fillRect(x, y, w, h) { if (h === 2) bars.push({ colour: this.fillStyle, w, y }); } };
  return { ctx, bars };
};

test("a bar per status with buildup, in its colour and as long as the meter is full", () => {
  const { ctx, bars } = rec();
  drawMeters(ctx, { x: 0, y: 0, radius: 10, meters: { rupture: { v: 50, need: 100 }, toxin: { v: 0, need: 100 } } });
  assert.deepEqual(bars.map((b) => b.colour), [PALETTE.status.rupture], "no bar for an empty meter");
  assert.equal(bars[0].w, 10, "half full: half of the 20-unit bar");
});

test("a poisoned enemy shows a full toxin bar; an enemy with no buildup shows none", () => {
  const a = rec();
  drawMeters(a.ctx, { x: 0, y: 0, radius: 10, status: { toxin: { dps: 5, life: 3 } }, meters: { rupture: { v: 25, need: 100 } } });
  assert.deepEqual(a.bars.map((b) => [b.colour, b.w]), [[PALETTE.status.rupture, 5], [PALETTE.status.toxin, 20]]);
  assert.ok(a.bars[1].y > a.bars[0].y, "stacked, not overlapping");
  const b = rec();
  drawMeters(b.ctx, { x: 0, y: 0, radius: 10 });
  assert.equal(b.bars.length, 0);
});
