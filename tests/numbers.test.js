import { test } from "node:test";
import { DISPLAY_SCALE } from "../src/render/type.js";
import assert from "node:assert/strict";
import { formatDamage, NumberPool } from "../src/render/numbers.js";
import { PALETTE, ELEMENT_COLOUR } from "../src/render/palette.js";

test("formatDamage formats small, comma and suffixed numbers", () => {
  assert.equal(formatDamage(999), "999");
  assert.equal(formatDamage(1234), "1,234");
  assert.equal(formatDamage(999_999), "999,999");
  assert.equal(formatDamage(1_250_000), "1.2M");
  assert.equal(formatDamage(3_400_000_000), "3.4B");
  assert.equal(formatDamage(2_000_000_000_000), "2.0T");
  assert.equal(formatDamage(12.6), "13");
});

test("NumberPool spawns, ages out and merges rapid status ticks on one target", () => {
  const pool = new NumberPool();
  pool.spawn({ targetId: 1, amount: 10, crit: false, source: "augment", tick: true, x: 5, y: 5 });
  pool.spawn({ targetId: 1, amount: 15, crit: false, source: "augment", tick: true, x: 5, y: 5 });
  assert.equal(pool.items.length, 1);
  assert.equal(pool.items[0].amount, 25);
  pool.update(0.7); // past the 0.6 s merge window
  pool.spawn({ targetId: 1, amount: 5, crit: false, source: "augment", tick: true, x: 5, y: 5 });
  assert.equal(pool.items.length, 2);
  pool.spawn({ targetId: 2, amount: 5, crit: true, source: "hit", x: 5, y: 5 });
  assert.equal(pool.items.length, 3);
  pool.update(1);
  assert.equal(pool.items.length, 0);
});

test("formatDamage rounds before choosing the unit", () => {
  assert.equal(formatDamage(999_999.6), "1.0M");
  assert.equal(formatDamage(999_999.4), "999,999");
});

test("numbers: strong tone draws larger than resist", () => {
  const sizes = [], fills = [];
  const ctx = new Proxy({ fillText() { sizes.push(parseInt(/(\d+)px/.exec(this.font)[1], 10)); fills.push(this.fillStyle); }, strokeText() {} },
    { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const size = (tone, element) => {
    sizes.length = 0; fills.length = 0;
    const pool = new NumberPool();
    pool.spawn({ targetId: 1, amount: 10, crit: false, source: "hit", x: 5, y: 5, tone, element });
    pool.update(0.5); pool.draw(ctx);
    return { size: sizes[0], fill: fills[0] };
  };
  const strong = size("strong", "plasma"), resist = size("resist"), plain = size(undefined);
  assert.ok(strong.size > plain.size && plain.size > resist.size);
  assert.equal(strong.fill, ELEMENT_COLOUR.plasma);
  assert.equal(resist.fill, PALETTE.term.dim);
});

import { mulberry } from "../src/rng.js";
const recCtx = () => {
  const fills = [], sizes = [];
  return { fills, sizes, ctx: new Proxy({ fillText(t) { fills.push([t, this.fillStyle]); sizes.push(parseInt(/(\d+)px/.exec(this.font)[1], 10)); }, strokeText() {} },
    { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }) };
};

test("NumberPool does not merge two direct hits on one target", () => {
  const pool = new NumberPool(mulberry(1));
  pool.spawn({ targetId: 1, amount: 10, crit: false, source: "hit", x: 5, y: 5, element: "plasma" });
  pool.spawn({ targetId: 1, amount: 15, crit: false, source: "hit", x: 5, y: 5, element: "cryo" });
  assert.equal(pool.items.length, 2);
});

test("NumberPool still merges status ticks on one target within the window", () => {
  const pool = new NumberPool(mulberry(1));
  pool.spawn({ targetId: 1, amount: 3, crit: false, source: "augment", x: 5, y: 5, element: "plasma", tick: true });
  pool.spawn({ targetId: 1, amount: 3, crit: false, source: "augment", x: 5, y: 5, element: "plasma", tick: true });
  assert.equal(pool.items.length, 1);
  assert.equal(pool.items[0].amount, 6);
});

test("NumberPool caps at 12, dropping the oldest", () => {
  const pool = new NumberPool(mulberry(1));
  for (let i = 0; i < 120; i++) pool.spawn({ targetId: i, amount: i + 1, crit: false, source: "hit", x: 0, y: 0 });
  assert.equal(pool.items.length, 12);
  assert.equal(pool.items[0].amount, 109);
});

import { showNumber } from "../src/render/numbers.js";
test("showNumber floats crits, reactions and damage-over-time ticks, and nothing with reduced effects", () => {
  assert.equal(showNumber({ amount: 8, crit: false }), false); // plain hits are the clutter
  assert.equal(showNumber({ amount: 8, crit: false, tick: true }), true); // a DoT shows as one rolling number per foe (2026-11-09)
  assert.equal(showNumber({ amount: 8, crit: false, tick: true }, true), false);
  assert.equal(showNumber({ amount: 30, crit: true }), true);
  assert.equal(showNumber({ amount: 40, crit: false, reactionId: "steam" }), true);
  assert.equal(showNumber({ amount: 30, crit: true }, true), false);
  assert.equal(showNumber({ amount: 0, crit: true }), false); // a zero (shield soak) never floats
});

test("crit number fill is PALETTE.crit and larger, with a CRIT! tag", () => {
  const pool = new NumberPool(mulberry(1));
  pool.spawn({ targetId: 1, amount: 99, crit: true, source: "hit", x: 5, y: 5, element: "plasma" });
  pool.update(0.5);
  const r = recCtx(); pool.draw(r.ctx);
  assert.deepEqual(r.fills.find(([t]) => t === "99"), ["99", PALETTE.crit]);
  assert.ok(r.fills.some(([t]) => t === "CRIT!"));
  assert.ok(r.sizes[0] >= 15);
});

test("element number fill is ELEMENT_COLOUR[element]; no element is kinetic white", () => {
  for (const el of ["plasma", "radiation", "nanites", "cryo", "gravity"]) {
    const pool = new NumberPool(mulberry(1));
    pool.spawn({ targetId: 1, amount: 7, crit: false, source: "hit", x: 5, y: 5, element: el });
    pool.update(0.5);
    const r = recCtx(); pool.draw(r.ctx);
    assert.equal(r.fills[0][1], ELEMENT_COLOUR[el]);
  }
  const pool = new NumberPool(mulberry(1));
  pool.spawn({ targetId: 1, amount: 7, crit: false, source: "hit", x: 5, y: 5 });
  pool.update(0.5);
  const r = recCtx(); pool.draw(r.ctx);
  assert.equal(r.fills[0][1], ELEMENT_COLOUR.kinetic);
});

test("numbers launch on a seeded arc and fall under gravity", () => {
  const a = new NumberPool(mulberry(7)), b = new NumberPool(mulberry(7));
  for (const p of [a, b]) p.spawn({ targetId: 1, amount: 5, crit: false, source: "hit", x: 0, y: 0 });
  assert.equal(a.items[0].vx, b.items[0].vx);
  assert.ok(Math.abs(a.items[0].vx) <= 40 && a.items[0].vy === -90);
  a.update(0.1);
  assert.ok(a.items[0].vy > -90 && a.items[0].y < 0);
});

test("number sizes stay under the diver: 10 / 12 / 14, with a 9px CRIT! tag (loop 2026-11-04: hierarchy)", () => {
  const sizeOf = (ev) => { const p = new NumberPool(mulberry(1)); p.spawn({ targetId: 1, amount: 5, source: "hit", x: 0, y: 0, ...ev }); p.update(0.5); const r = recCtx(); p.draw(r.ctx); return r.sizes[0]; };
  const px = (n) => Math.round(n * DISPLAY_SCALE); // design sizes in the old Pixelify px, drawn in Jersey 10
  assert.equal(sizeOf({ crit: false }), px(10));
  assert.equal(sizeOf({ crit: true }), px(12));
  assert.equal(sizeOf({ crit: false, reactionId: "x", colour: "#fff" }), px(14));
});
