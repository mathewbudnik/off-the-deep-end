import { test } from "node:test";
import assert from "node:assert/strict";
import { rupturePct, RUPTURE_FADE, STATUS } from "../src/status.js";
import { ENDLESS_HUNT_AFTER, LEAK, hunting, leakEvery } from "../src/world.js";
import { simulateRun } from "../src/harness.js";

test("rupture takes its full share of a grunt until endless hardens, then fades to the boss share", () => {
  assert.equal(rupturePct(false, 0), STATUS.rupture.pct);
  assert.equal(rupturePct(false, RUPTURE_FADE[0]), STATUS.rupture.pct);
  assert.ok(Math.abs(rupturePct(false, (RUPTURE_FADE[0] + RUPTURE_FADE[1]) / 2) - (STATUS.rupture.pct + STATUS.rupture.bossPct) / 2) < 1e-9);
  assert.equal(rupturePct(false, RUPTURE_FADE[1] + 500), STATUS.rupture.bossPct);
  assert.equal(rupturePct(true, 0), STATUS.rupture.bossPct);
});

test("the hunt starts at ENDLESS_HUNT_AFTER s of endless only", () => {
  assert.equal(hunting({ endless: false, endlessT: 5000 }), false);
  assert.equal(hunting({ endless: true, endlessT: ENDLESS_HUNT_AFTER - 1 }), false);
  assert.equal(hunting({ endless: true, endlessT: ENDLESS_HUNT_AFTER }), true);
});

test("the leak's wait halves every LEAK.halve s down to LEAK.min", () => {
  assert.equal(leakEvery(ENDLESS_HUNT_AFTER), LEAK.first);
  assert.ok(Math.abs(leakEvery(ENDLESS_HUNT_AFTER + LEAK.halve) - LEAK.first / 2) < 1e-9);
  assert.equal(leakEvery(ENDLESS_HUNT_AFTER + 100 * LEAK.halve), LEAK.min);
});

// 2026-11-20: this firstCard run held every item at level 3 and kited a full arena of unkillable grunts past the harness's 1e6-step guard
// (balance.test.js read a null result). The hunt and the leak end it.
test("an every-item endless run ends", () => {
  const r = simulateRun("2026-08-10", "firstCard", 1, { dt: 1 / 20 });
  assert.ok(r.endlessT == null || r.endlessT < ENDLESS_HUNT_AFTER + 600, `endless ran ${r.endlessT}s`);
});
