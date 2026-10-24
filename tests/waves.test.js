import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TIER_SECONDS, FINAL_TIER, OVERTIME_MAX_SECONDS, ENEMY_TYPES,
  tierPlan, finalWave, overtimePlan, pickType,
} from '../src/waves.js';
import { rngFor } from '../src/rng.js';

const KEY = '2026-10-24';
const SAMPLES = [0, 5, 10, 20, 30, 40];

function ratesAt(plan) {
  return SAMPLES.map((t) => plan.spawnRate(t));
}

test('constants match the spec', () => {
  assert.equal(TIER_SECONDS, 40);
  assert.equal(FINAL_TIER, 8);
  assert.equal(OVERTIME_MAX_SECONDS, 180);
});

test('tierPlan is identical for the same key and tier', () => {
  const a = tierPlan(KEY, 3);
  const b = tierPlan(KEY, 3);
  assert.deepEqual(ratesAt(a), ratesAt(b));
  assert.deepEqual(a.mix, b.mix);
  assert.equal(a.hpMult, b.hpMult);
  assert.equal(a.dmgMult, b.dmgMult);
});

test('tier 2 spawns more per second than tier 1 at every sample time', () => {
  const t1 = tierPlan(KEY, 1);
  const t2 = tierPlan(KEY, 2);
  SAMPLES.forEach((t, i) => {
    assert.ok(t2.spawnRate(t) > t1.spawnRate(t), `at t=${t}`);
  });
});

test('spawn rate ramps up inside a tier', () => {
  const plan = tierPlan(KEY, 2);
  assert.ok(plan.spawnRate(TIER_SECONDS) > plan.spawnRate(0));
});

test('tier 1 is mostly swarmers', () => {
  const mix = tierPlan(KEY, 1).mix;
  const total = Object.values(mix).reduce((s, w) => s + w, 0);
  assert.ok(mix.swarmer / total >= 0.8, JSON.stringify(mix));
});

test('mixes only reference known enemy types and never the boss', () => {
  for (let tier = 1; tier < FINAL_TIER; tier++) {
    for (const type of Object.keys(tierPlan(KEY, tier).mix)) {
      assert.ok(ENEMY_TYPES[type], `unknown type ${type} in tier ${tier}`);
      assert.notEqual(type, 'boss');
    }
  }
});

test('hp and damage multipliers grow per tier', () => {
  const t1 = tierPlan(KEY, 1);
  const t2 = tierPlan(KEY, 2);
  assert.equal(t1.hpMult, 1);
  assert.ok(t2.hpMult > t1.hpMult);
  assert.ok(t2.dmgMult > t1.dmgMult);
});

test('mixes vary between days', () => {
  const mixes = new Set();
  for (let d = 1; d <= 10; d++) {
    mixes.add(JSON.stringify(tierPlan(`2026-10-${String(d).padStart(2, '0')}`, 4).mix));
  }
  assert.ok(mixes.size > 1);
});

test('finalWave contains exactly one boss', () => {
  const plan = finalWave(KEY);
  const bosses = plan.spawns.filter((s) => s.type === 'boss');
  assert.equal(bosses.length, 1);
  assert.ok(bosses[0].at > 0 && bosses[0].at <= TIER_SECONDS);
});

test('finalWave uses the final tier rates and multipliers', () => {
  const plan = finalWave(KEY);
  const tier = tierPlan(KEY, FINAL_TIER);
  assert.deepEqual(ratesAt(plan), ratesAt(tier));
  assert.equal(plan.hpMult, tier.hpMult);
  assert.equal(plan.dmgMult, tier.dmgMult);
});

test('overtimePlan(180).dmgMult is at least 64', () => {
  assert.ok(overtimePlan(OVERTIME_MAX_SECONDS).dmgMult >= 64);
});

test('overtime hp and damage double every 30 s', () => {
  const a = overtimePlan(60);
  const b = overtimePlan(90);
  assert.equal(b.hpMult, a.hpMult * 2);
  assert.equal(b.dmgMult, a.dmgMult * 2);
});

test('overtime spawn rate rises with time', () => {
  const plan = overtimePlan(0);
  assert.ok(overtimePlan(60).spawnRate(0) > plan.spawnRate(0));
});

test('pickType returns only types with positive weight', () => {
  const rng = rngFor(KEY, 'pick-test');
  const mix = { swarmer: 3, runner: 0, tank: 1 };
  for (let i = 0; i < 200; i++) {
    const type = pickType(rng, mix);
    assert.ok(type === 'swarmer' || type === 'tank', type);
  }
});

test('pickType is weighted', () => {
  const rng = rngFor(KEY, 'weights');
  const counts = { swarmer: 0, tank: 0 };
  for (let i = 0; i < 4000; i++) counts[pickType(rng, { swarmer: 3, tank: 1 })]++;
  const share = counts.swarmer / 4000;
  assert.ok(share > 0.7 && share < 0.8, `swarmer share ${share}`);
});

test('ENEMY_TYPES has the five types with the required fields', () => {
  for (const name of ['swarmer', 'runner', 'tank', 'shooter', 'boss']) {
    const e = ENEMY_TYPES[name];
    assert.ok(e, name);
    for (const field of ['hp', 'speed', 'damage', 'radius', 'coins', 'xp', 'colour']) {
      assert.notEqual(e[field], undefined, `${name}.${field}`);
    }
    assert.ok(Number.isInteger(e.coins) && e.coins > 0, `${name}.coins`);
    assert.ok(Number.isInteger(e.xp) && e.xp > 0, `${name}.xp`);
  }
  assert.equal(ENEMY_TYPES.shooter.ranged, true);
  assert.equal(ENEMY_TYPES.shooter.range, 220);
  assert.equal(ENEMY_TYPES.shooter.fireEvery, 1.8);
});

test('enemy colours are cool (hue between green and cyan)', () => {
  for (const [name, e] of Object.entries(ENEMY_TYPES)) {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(e.colour);
    assert.ok(m, `${name} colour is hex`);
    const [r, g, b] = m.slice(1).map((h) => parseInt(h, 16));
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    assert.ok(max > min, `${name} is not grey`);
    let hue;
    if (max === r) hue = 60 * (((g - b) / (max - min)) % 6);
    else if (max === g) hue = 60 * ((b - r) / (max - min) + 2);
    else hue = 60 * ((r - g) / (max - min) + 4);
    if (hue < 0) hue += 360;
    assert.ok(hue >= 90 && hue <= 200, `${name} hue ${hue.toFixed(1)}`);
  }
});
