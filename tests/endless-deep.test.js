import { test } from "node:test";
import assert from "node:assert/strict";
import { rupturePct, RUPTURE_FADE, STATUS } from "../src/status.js";
import { DEEP_HITS, deepHitExtra } from "../src/world.js";
import { simulateRun } from "../src/harness.js";

test("rupture takes its full share of a grunt until endless hardens, then fades to the boss share", () => {
  assert.equal(rupturePct(false, 0), STATUS.rupture.pct);
  assert.equal(rupturePct(false, RUPTURE_FADE[0]), STATUS.rupture.pct);
  assert.ok(Math.abs(rupturePct(false, (RUPTURE_FADE[0] + RUPTURE_FADE[1]) / 2) - (STATUS.rupture.pct + STATUS.rupture.bossPct) / 2) < 1e-9);
  assert.equal(rupturePct(false, RUPTURE_FADE[1] + 500), STATUS.rupture.bossPct);
  assert.equal(rupturePct(true, 0), STATUS.rupture.bossPct);
});

test("deep endless hits cost 1 more heart from DEEP_HITS.from s, and 1 more each DEEP_HITS.every s", () => {
  const at = (endlessT, endless = true) => deepHitExtra({ endless, endlessT });
  assert.equal(at(5000, false), 0, "never outside endless");
  assert.equal(at(DEEP_HITS.from - 1), 0);
  assert.equal(at(DEEP_HITS.from), 1);
  assert.equal(at(DEEP_HITS.from + DEEP_HITS.every), 2);
  assert.equal(at(DEEP_HITS.from + 2 * DEEP_HITS.every - 1), 2);
});

// 2026-11-20: this firstCard run held every item at level 3 and kited a full arena of unkillable grunts past the harness's 1e6-step guard
// (balance.test.js read a null result). Rupture's endless fade ends it; deep hits cover the long tail (balance.test.js, god builds).
test("an every-item endless run ends", () => {
  const r = simulateRun("2026-08-10", "firstCard", 1, { dt: 1 / 20 });
  assert.ok(r.endlessT != null && r.endlessT < 1800, `endless ran ${r.endlessT}s`);
});
