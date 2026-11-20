// Status buildup (design 2026-11-02 §3 V2, Elden Ring style): hits fill a meter, a full meter triggers and resets,
// and each trigger raises that enemy's threshold.
import { test } from "node:test";
import assert from "node:assert/strict";
import { STATUS, BASE_THRESHOLD, buildUp, decayMeters, meterFrac } from "../src/status.js";

test("a meter fills with buildup and triggers once when full, then resets", () => {
  const e = { hp: 100, maxHp: 100 }, need = BASE_THRESHOLD * STATUS.gruntFirst; // a grunt's first meter is the easiest (tuning pass 2026-11-19)
  assert.equal(buildUp(e, "rupture", need * 0.6), false);
  assert.equal(meterFrac(e, "rupture"), 0.6);
  assert.equal(buildUp(e, "rupture", need * 0.6), true);
  assert.equal(meterFrac(e, "rupture"), 0, "a trigger empties the meter (overflow is lost, as in Elden Ring)");
});

test("each trigger raises that enemy's threshold by STATUS.rise", () => {
  const e = {}, first = BASE_THRESHOLD * STATUS.gruntFirst;
  buildUp(e, "toxin", first);
  assert.equal(e.meters.toxin.need, first * STATUS.rise);
  assert.equal(buildUp(e, "toxin", first), false, "the same buildup no longer triggers it");
  assert.equal(buildUp(e, "rupture", first), true, "each status has its own threshold");
});

test("a grunt's first meter fills sooner than the base threshold; a boss's is harder", () => {
  const grunt = {}, boss = { boss: {} };
  buildUp(grunt, "toxin", 1); buildUp(boss, "toxin", 1);
  assert.equal(grunt.meters.toxin.need, BASE_THRESHOLD * STATUS.gruntFirst);
  assert.ok(grunt.meters.toxin.need < BASE_THRESHOLD);
  assert.equal(boss.meters.toxin.need, BASE_THRESHOLD * STATUS.bossResist);
});

test("grunts' meters drain over time; a boss's never do", () => {
  const grunt = {}, boss = { boss: {} };
  buildUp(grunt, "rupture", 50); buildUp(boss, "rupture", 50);
  decayMeters(grunt, 2); decayMeters(boss, 2);
  assert.equal(grunt.meters.rupture.v, 50 - 2 * STATUS.decay);
  assert.equal(boss.meters.rupture.v, 50);
  decayMeters(grunt, 60);
  assert.equal(grunt.meters.rupture.v, 0);
});

test("bosses start with a higher threshold", () => {
  const boss = { boss: {} };
  buildUp(boss, "rupture", 1);
  assert.equal(boss.meters.rupture.need, BASE_THRESHOLD * STATUS.bossResist);
});
