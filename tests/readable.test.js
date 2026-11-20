import { test } from "node:test";
import assert from "node:assert/strict";
import { realDamage, statChanges, diverLine } from "../src/ui/readable.js";
import { buildDay } from "../src/daily.js";
import { createWorld, statsWith } from "../src/world.js";
import { rngFor } from "../src/rng.js";

const S = { damage: 10, fireRate: 3, maxHp: 5, dashCd: 1.6, crit: 0.05, critMult: 2, speed: 120 };

test("realDamage turns percent-of-damage phrases into damage at the diver's stats", () => {
  assert.equal(realDamage("Hits arc to 1 foe for 60% damage", S), "Hits arc to 1 foe for 6 damage");
  assert.equal(realDamage("Foes near you take 300% of your damage per second", S), "Foes near you take 30 damage a second");
  assert.equal(realDamage("Beam hits for 120% of gun DPS", S), "Beam hits for 36 damage a second");
  assert.equal(realDamage("Stand still: 300% dart damage", S), "Stand still: 30-damage darts");
  assert.equal(realDamage("Rams for 60% of your damage per max heart", S), "Rams for 6 damage per max heart");
});

test("realDamage keeps ranges and leaves other text alone", () => {
  assert.equal(realDamage("Blast for 140→260% damage", S), "Blast for 14→26 damage");
  assert.equal(realDamage("+20% fire rate, +20% speed", S), "+20% fire rate, +20% speed");
  assert.equal(realDamage("for 60% damage", null), "for 60% damage");
});

test("statChanges lists only the stats that move", () => {
  assert.deepEqual(statChanges(S, { ...S, damage: 13, fireRate: 3.6 }), ["Dart 10 → 13", "3.0 → 3.6 shots/s"]);
  assert.deepEqual(statChanges(S, S), []);
  assert.deepEqual(statChanges(null, S), []);
});

test("diverLine reads the diver's own numbers", () => {
  assert.equal(diverLine(S), "DART 10 · 3.0 SHOTS/S · 5 HEARTS · DASH 1.6s");
  assert.equal(diverLine(null), "");
});

test("statsWith previews a pick against the run's stats without changing the world", () => {
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  const kept = JSON.stringify(w.stats);
  const flat = statsWith(w, "overcharged-spleen", 1);
  assert.equal(statChanges(flat.before, flat.after).length, 2); // +30% damage, +10% fire rate
  const rage = statsWith(w, "rage-juice", 1);
  assert.deepEqual(statChanges(rage.before, rage.after), []); // only while enraged: nothing moves now
  assert.equal(JSON.stringify(w.stats), kept);
});
