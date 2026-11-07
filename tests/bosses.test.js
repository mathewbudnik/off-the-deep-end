import test from "node:test";
import assert from "node:assert/strict";
import { createBoss, damageBoss, tickBoss, getBossPhaseHp, bossForDay } from "../src/bosses.js";

const strains = [
  ["sentinel", ["plating", "barrier", "flesh"], ["radiation", "nanites", "plasma"]],
  ["hive_mother", ["swarm", "flesh", "barrier"], ["gravity", "plasma", "nanites"]],
  ["prism_core", ["barrier", "plating", "flesh"], ["nanites", "radiation", "plasma"]],
];

for (const [strain, layers, counters] of strains) {
  test(`${strain}: three sequential layers require three breaks`, () => {
    const boss = createBoss(strain);
    for (let phase = 0; phase < 3; phase++) {
      assert.equal(boss.phaseIndex, phase);
      assert.equal(boss.layer, layers[phase]);
      assert.equal(boss.hp, 300);
      const result = damageBoss(boss, 200, counters[phase]);
      assert.deepEqual(result, {
        damageDealt: 300, layerBroken: true, phaseTransition: true, isDead: phase === 2,
      });
      if (phase < 2) {
        assert.equal(boss.dead, false);
        assert.equal(boss.transitionRemaining, 0.5);
        tickBoss(boss, 0.5);
      }
    }
    assert.equal(boss.hp, 0);
    assert.equal(boss.dead, true);
    assert.deepEqual(damageBoss(boss, 1000, "plasma"), {
      damageDealt: 0, layerBroken: false, phaseTransition: false, isDead: true,
    });
  });

  test(`${strain}: overkill never skips a layer and transitions reject damage`, () => {
    const boss = createBoss(strain, 2);
    assert.equal(boss.hp, 426);
    assert.equal(damageBoss(boss, 100000, "cryo").damageDealt, 426);
    assert.equal(boss.phaseIndex, 1);
    assert.equal(boss.hp, 426);
    assert.equal(damageBoss(boss, 100000, "cryo").damageDealt, 0);
    tickBoss(boss, 0.25);
    assert.equal(damageBoss(boss, 100000, "cryo").damageDealt, 0);
    tickBoss(boss, 0.25);
    assert.equal(damageBoss(boss, 1, "cryo").damageDealt, 1);
    assert.equal(boss.hp, 425);
  });
}

test("phase HP follows the specified rounded exponential scaling", () => {
  for (const phase of [0, 1, 2]) {
    assert.equal(getBossPhaseHp(phase), 300);
    assert.equal(getBossPhaseHp(phase, 0), 300);
    assert.equal(getBossPhaseHp(phase, 2), 426);
    assert.equal(getBossPhaseHp(phase, 3), 605);
  }
});

test("weak and neutral damage preserve fractional health without a phase event", () => {
  const boss = createBoss("sentinel");
  assert.deepEqual(damageBoss(boss, 10, "gravity"), {
    damageDealt: 7.5, layerBroken: false, phaseTransition: false, isDead: false,
  });
  assert.equal(damageBoss(boss, 10, "cryo").damageDealt, 10);
  assert.equal(boss.hp, 282.5);
  assert.equal(boss.phaseIndex, 0);
});

test("transition clocks are deterministic and clamp large timesteps", () => {
  const one = createBoss("sentinel"), split = createBoss("sentinel");
  damageBoss(one, 300, "cryo");
  damageBoss(split, 300, "cryo");
  tickBoss(one, 2);
  tickBoss(split, 0.25);
  tickBoss(split, 0.25);
  assert.deepEqual(one, split);
  assert.equal(one.transitionRemaining, 0);
  tickBoss(one, 0);
  assert.deepEqual(one, split);
});

test("five 0.1-second steps end transition invulnerability at 0.5 seconds", () => {
  const boss = createBoss("sentinel");
  damageBoss(boss, 300, "cryo");
  for (let i = 0; i < 5; i++) tickBoss(boss, 0.1);
  assert.equal(damageBoss(boss, 1, "cryo").damageDealt, 1);
});

test("separate bosses do not share health or transition state", () => {
  const a = createBoss("sentinel"), b = createBoss("sentinel");
  damageBoss(a, 300, "cryo");
  assert.equal(b.phaseIndex, 0);
  assert.equal(b.hp, 300);
  assert.equal(b.transitionRemaining, 0);
});

test("one daily boss per weekday, Monday to Sunday, across months, years and leap days", () => {
  const week = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-08"].map(bossForDay); // Mon-Sun
  assert.deepEqual(week, ["sentinel", "hive_mother", "prism_core", "dread_maw", "pyroclast", "vector", "rime_stalker"]);
  assert.equal(bossForDay("2026-11-09"), "sentinel", "the next Monday");
  assert.equal(bossForDay("2026-12-31"), "dread_maw"); // a Thursday
  assert.equal(bossForDay("2027-01-01"), "pyroclast"); // a Friday: no reset at the new year
  assert.equal(bossForDay("2028-02-29"), "hive_mother"); // a Tuesday
  assert.equal(bossForDay("2028-03-01"), "prism_core");
});

test("daily boss selection rejects malformed dates rather than silently rolling months", () => {
  for (const key of ["2026-02-29", "2026-13-01", "2026-2-1", "not-a-day"]) {
    assert.throws(() => bossForDay(key), RangeError);
  }
});
