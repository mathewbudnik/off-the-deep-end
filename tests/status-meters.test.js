// The status meter bars under enemies (render/draw.js drawMeters).
import { test } from "node:test";
import assert from "node:assert/strict";
import { drawMeters, showsMeter, METER_ICONS } from "../src/render/draw.js";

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

// Playtesters 2026-11-03: they could not tell the bars apart. Each bar carries its icon, in its colour, left of the bar.
test("each meter bar carries its icon: a skull on toxin, a hook on rupture, in the bar's colour", () => {
  assert.notDeepEqual(METER_ICONS.toxin, METER_ICONS.rupture);
  for (const kind of ["toxin", "rupture"]) {
    const px = [];
    const ctx = { fillStyle: "", fillRect(x, y, w, h) { if (w === 1 && h === 1) px.push({ x, colour: this.fillStyle }); else if (h === 2) this.barX = x; } };
    drawMeters(ctx, { x: 0, y: 0, radius: 10, meters: { [kind]: { v: 50, need: 100 } } });
    const lit = METER_ICONS[kind].join("").split("").filter((c) => c === "#").length;
    assert.equal(px.length, lit, `${kind}: every lit pixel of the icon is drawn`);
    assert.ok(px.every((p) => p.colour === PALETTE.status[kind] && p.x < ctx.barX), `${kind}: in its colour, left of the bar`);
  }
});
