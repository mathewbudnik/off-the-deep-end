// The dash cooldown bar under the diver (Enter the Gungeon's reload bar): shown only while the dash recharges.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dashMeter } from "../src/render/draw.js";

const world = (dashT, dashCd = 1.6, hp = 3) => ({ dashT, stats: { dashCd }, player: { hp } });

test("dashMeter: the recharged fraction while the dash is down, null once it is ready", () => {
  assert.equal(dashMeter(world(0)), null);
  assert.deepEqual(dashMeter(world(1.6)), { k: 0 });
  assert.deepEqual(dashMeter(world(0.4)), { k: 0.75 });
  assert.deepEqual(dashMeter(world(0.6, 1.2)), { k: 0.5 }); // a faster dash (Fizzy Legs) fills over its own cooldown
});

test("dashMeter: no bar for a dead diver, and never outside 0..1", () => {
  assert.equal(dashMeter(world(0.8, 1.6, 0)), null);
  assert.deepEqual(dashMeter(world(2, 1.6)), { k: 0 }); // a cooldown longer than the stat (it dropped mid-recharge)
  assert.equal(dashMeter({ dashT: 0.5, player: { hp: 3 } }).k >= 0, true); // no stats yet: still a number
});
