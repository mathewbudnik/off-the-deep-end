// Status buildup (design 2026-11-02 §3 V2, Elden Ring style): hits fill a meter, a full meter triggers and resets,
// and each trigger raises that enemy's threshold.
import { test } from "node:test";
import assert from "node:assert/strict";
import { STATUS, BASE_THRESHOLD, buildUp, decayMeters, meterFrac } from "../src/status.js";

test("a meter fills with buildup and triggers once when full, then resets", () => {
  const e = { hp: 100, maxHp: 100 };
  assert.equal(buildUp(e, "bleed", 60), false);
  assert.equal(meterFrac(e, "bleed"), 0.6);
  assert.equal(buildUp(e, "bleed", 60), true);
  assert.equal(meterFrac(e, "bleed"), 0, "a trigger empties the meter (overflow is lost, as in Elden Ring)");
});

test("each trigger raises that enemy's threshold by STATUS.rise", () => {
  const e = {};
  buildUp(e, "toxin", BASE_THRESHOLD);
  assert.equal(e.meters.toxin.need, BASE_THRESHOLD * STATUS.rise);
  assert.equal(buildUp(e, "toxin", BASE_THRESHOLD), false, "the same buildup no longer triggers it");
  assert.equal(buildUp(e, "bleed", BASE_THRESHOLD), true, "each status has its own threshold");
});

test("grunts' meters drain over time; a boss's never do", () => {
  const grunt = {}, boss = { boss: {} };
  buildUp(grunt, "bleed", 50); buildUp(boss, "bleed", 50);
  decayMeters(grunt, 2); decayMeters(boss, 2);
  assert.equal(grunt.meters.bleed.v, 50 - 2 * STATUS.decay);
  assert.equal(boss.meters.bleed.v, 50);
  decayMeters(grunt, 60);
  assert.equal(grunt.meters.bleed.v, 0);
});

test("bosses start with a higher threshold", () => {
  const boss = { boss: {} };
  buildUp(boss, "bleed", 1);
  assert.equal(boss.meters.bleed.need, BASE_THRESHOLD * STATUS.bossResist);
});
