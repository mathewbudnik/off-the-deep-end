import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TIER_SECONDS, FINAL_TIER, BOSS_AT, BOSS_ADDS, SURGE_SECONDS, ENDLESS_HARD_AFTER, ENEMY_TYPES,
  tierPlan, bossWave, isBossTier, lungerFrom, endlessPressure, pickType, LUNGER_INTRO, LUNGER_SHARE, LATE_AT,
  finalEscalation, FINAL_GRACE_SECONDS, ENDLESS_GRACE_SECONDS,
} from '../src/waves.js';
import { PALETTE } from '../src/render/palette.js';
import { rngFor } from '../src/rng.js';

const KEY = '2026-10-24';
const SAMPLES = [0, 5, 10, 20, 30, 40];

function ratesAt(plan) {
  return SAMPLES.map((t) => plan.spawnRate(t));
}

test('constants match the v2 spec', () => {
  assert.equal(TIER_SECONDS, 25);
  assert.equal(FINAL_TIER, 6);
  assert.equal(BOSS_AT, 2);
  assert.equal(SURGE_SECONDS, 6);
});

test('tier plan surges in the last 6 s', () => {
  const plan = tierPlan(KEY, 2);
  assert.ok(plan.spawnRate(20) >= 2 * plan.spawnRate(18) * 0.9);
  assert.ok(plan.spawnRate(TIER_SECONDS - SURGE_SECONDS) >= 1.9 * plan.spawnRate(TIER_SECONDS - SURGE_SECONDS - 0.01));
});

test('the boss floor brings the boss at 2 s and no floor grunts at all: the boss fights alone (Mathew 2026-11-08)', () => {
  const plan = bossWave(KEY, FINAL_TIER);
  assert.equal(plan.spawns[0].at, 2);
  for (const t of [0, 1.9, 10, 22, 200]) assert.deepEqual([plan.spawnRate(t), plan.lungerRate(t), plan.specialRate(t)], [0, 0, 0], `t ${t}`);
  assert.equal(BOSS_ADDS, 0);
  assert.equal(plan.burst, 0);
});

test('tier-1 grunts die in 2 or 3 base shots', () => {
  for (const t of ['swarmer', 'runner']) {
    const shots = Math.ceil(ENEMY_TYPES[t].hp * tierPlan(KEY, 1).hpMult / 10);
    assert.ok(shots === 2 || shots === 3, `${t} ${shots}`);
  }
});

test('cap starts at 13, reaches 23 by tier 5, never exceeds 24; boss and endless floors stay at 20', () => {
  assert.equal(tierPlan(KEY, 1).cap, 13);
  assert.equal(tierPlan(KEY, 5).cap, 23);
  for (let tier = 1; tier <= 5; tier++) assert.ok(tierPlan(KEY, tier).cap <= 24);
  for (let tier = 6; tier <= 8; tier++) assert.equal(tierPlan(KEY, tier).cap, 20);
});

test('burst is 5', () => {
  assert.equal(tierPlan(KEY, 1).burst, 5);
  assert.equal(tierPlan(KEY, 6).burst, 5);
});

const DAYS = (n) => Array.from({ length: n }, (_, i) => `2026-${String(1 + Math.floor(i / 28)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`);

test('lungerFrom is floor 2 every day (fight plan stage 1; was seeded 2-4)', () => {
  for (const k of DAYS(60)) assert.equal(lungerFrom(k), 2, k);
});

test('lungers are their own channel: none before lungerFrom(key), a rate from it on, never in the mix', () => {
  for (const k of DAYS(30)) {
    const from = lungerFrom(k);
    for (let tier = 1; tier <= 8; tier++) {
      const plan = tierPlan(k, tier);
      assert.equal(plan.mix.lunger, undefined, `${k} tier ${tier}`);
      assert.equal(plan.lungerRate(LATE_AT) > 0, tier >= from, `${k} tier ${tier}`);
      assert.equal(plan.lungerRate(0) > 0, tier > from, `${k} tier ${tier}`); // on their first floor they wait until LATE_AT
    }
  }
});

test('lungers arrive at LUNGER_INTRO of their rate on their first tier, then full rate (cycle 5: one new threat at a time)', () => {
  const base = (tier) => 1 + (tier < FINAL_TIER ? 0.60 : 0.35) * (tier - 1);
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);
  for (const k of DAYS(30)) {
    const from = lungerFrom(k);
    close(tierPlan(k, from).lungerRate(LATE_AT), LUNGER_INTRO * LUNGER_SHARE * base(from) * (1 + 0.5 * LATE_AT / 25));
    close(tierPlan(k, from + 1).lungerRate(0), LUNGER_SHARE * base(from + 1));
  }
});

test('endless tiers stop compounding hp and damage at FINAL_TIER', () => {
  assert.equal(tierPlan(KEY, 9).hpMult, tierPlan(KEY, FINAL_TIER).hpMult);
  assert.equal(tierPlan(KEY, 20).dmgMult, tierPlan(KEY, FINAL_TIER).dmgMult);
  assert.ok(tierPlan(KEY, FINAL_TIER).hpMult > tierPlan(KEY, FINAL_TIER - 1).hpMult);
});

test('bossWave has exactly one boss at BOSS_AT and the boss is never in a mix', () => {
  const plan = bossWave(KEY, FINAL_TIER);
  const bosses = plan.spawns.filter((s) => s.type === 'boss');
  assert.equal(bosses.length, 1);
  assert.equal(bosses[0].at, BOSS_AT);
  for (let tier = 1; tier <= 13; tier++) assert.equal(tierPlan(KEY, tier).mix.boss, undefined);
  assert.equal(plan.mix.boss, undefined);
});

test('isBossTier: 6, 11, 16 true; 1, 5, 7, 12 false', () => {
  for (const t of [6, 11, 16]) assert.equal(isBossTier(t), true, String(t));
  for (const t of [1, 5, 7, 12]) assert.equal(isBossTier(t), false, String(t));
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

test('mixes only reference known enemy types and never the boss', () => {
  for (let tier = 1; tier < FINAL_TIER; tier++) {
    for (const type of Object.keys(tierPlan(KEY, tier).mix)) {
      assert.ok(ENEMY_TYPES[type], `unknown type ${type} in tier ${tier}`);
      assert.notEqual(type, 'boss');
    }
  }
});

test('tier 1 mix is swarmer 6, runner 2', () => {
  assert.deepEqual(tierPlan(KEY, 1).mix, { swarmer: 6, runner: 2 });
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

test('bossWave(final tier) contains exactly one boss', () => {
  const plan = bossWave(KEY, FINAL_TIER);
  const bosses = plan.spawns.filter((s) => s.type === 'boss');
  assert.equal(bosses.length, 1);
  assert.ok(bosses[0].at > 0 && bosses[0].at <= TIER_SECONDS);
});

test('bossWave(final tier) keeps the final tier multipliers (its spawn rates are all 0)', () => {
  const plan = bossWave(KEY, FINAL_TIER);
  const tier = tierPlan(KEY, FINAL_TIER);
  assert.equal(plan.hpMult, tier.hpMult);
  assert.equal(plan.dmgMult, tier.dmgMult);
});

test('endlessPressure is flat before 180 s and doubles every 45 s after', () => {
  assert.equal(ENDLESS_HARD_AFTER, 180);
  assert.deepEqual(endlessPressure(0), { mult: 1, capBonus: 0, speedMult: 1 });
  assert.deepEqual(endlessPressure(180), { mult: 1, capBonus: 0, speedMult: 1 });
  assert.equal(endlessPressure(225).mult, 2);
  assert.equal(endlessPressure(270).mult, 4);
});

test('stall backstop: the final boss escalates after its 45 s grace, endless bosses after a shorter one', () => {
  assert.equal(FINAL_GRACE_SECONDS, 45); // was 90 (Mathew 2026-11-15: kiting a boss for 5+ minutes must not win)
  assert.ok(ENDLESS_GRACE_SECONDS < FINAL_GRACE_SECONDS);
  assert.equal(finalEscalation(TIER_SECONDS + FINAL_GRACE_SECONDS), 1);
  assert.equal(finalEscalation(TIER_SECONDS + FINAL_GRACE_SECONDS + 16), 2);
  assert.equal(finalEscalation(TIER_SECONDS + ENDLESS_GRACE_SECONDS + 16, ENDLESS_GRACE_SECONDS), 2);
});

test('speedMult is 1 before 180 s, rises after, and never exceeds 1.6', () => {
  assert.equal(endlessPressure(180).speedMult, 1);
  assert.equal(endlessPressure(100).speedMult, 1);
  assert.ok(Math.abs(endlessPressure(225).speedMult - 1.15) < 1e-9);
  assert.ok(endlessPressure(300).speedMult > endlessPressure(225).speedMult);
  assert.equal(endlessPressure(5000).speedMult, 1.6);
});

test('capBonus rises to at most 20', () => {
  assert.equal(endlessPressure(200).capBonus, 1);
  assert.equal(endlessPressure(580).capBonus, 20);
  assert.equal(endlessPressure(5000).capBonus, 20);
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

test('ENEMY_TYPES is exactly swarmer, runner, lunger, marked, spitter, eel, puffer, bloater, shieldbearer, brood, boss with the required fields', () => {
  assert.deepEqual(Object.keys(ENEMY_TYPES), ['swarmer', 'runner', 'lunger', 'marked', 'spitter', 'eel', 'puffer', 'bloater', 'shieldbearer', 'brood', 'boss']);
  for (const [name, e] of Object.entries(ENEMY_TYPES)) {
    for (const field of ['hp', 'speed', 'damage', 'radius', 'xp', 'colour']) {
      assert.notEqual(e[field], undefined, `${name}.${field}`);
    }
    assert.equal('coins' in e, false, `${name}.coins`);
    assert.ok(Number.isInteger(e.xp) && e.xp > 0, `${name}.xp`);
  }
  assert.deepEqual(ENEMY_TYPES.lunger.lunge, { range: 140, windup: 0.6, speed: 430, time: 0.32, recover: 0.9, damage: 22, cone: 26 });
  assert.equal(ENEMY_TYPES.marked.flees, true);
});

const hslOf = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d > 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  return { h: (h + 360) % 360, s };
};

test('enemy colours are the mutant palette', () => {
  for (const [name, e] of Object.entries(ENEMY_TYPES)) {
    assert.ok(PALETTE.mutant.includes(e.colour), `${name} colour ${e.colour} is in PALETTE.mutant`);
  }
});

test('no enemy is mint or warm', () => {
  for (const [name, e] of Object.entries(ENEMY_TYPES)) {
    const { h, s } = hslOf(e.colour);
    assert.ok(h < 140 || h > 175, `${name} is mint (hue ${h.toFixed(1)})`);
    assert.ok(!(h <= 45 && s > 0.5), `${name} is warm (hue ${h.toFixed(1)}, sat ${s.toFixed(2)})`);
  }
});

test('hurtboxes and pushboxes match handoff 4.1', () => {
  const box = (t) => [ENEMY_TYPES[t].radius, ENEMY_TYPES[t].push];
  assert.deepEqual(box('swarmer'), [10, 9]);
  assert.deepEqual(box('runner'), [8, 7]);
  assert.deepEqual(box('lunger'), [14, 12]);
  assert.equal(ENEMY_TYPES.lunger.lunge.cone, 26);
});

test('early enemies: swarmer 90, lunger 65, runner stays 115', () => {
  assert.equal(ENEMY_TYPES.swarmer.speed, 90);
  assert.equal(ENEMY_TYPES.lunger.speed, 65);
  assert.equal(ENEMY_TYPES.runner.speed, 115);
});

test('dmgMult grows 1.12 per floor (independent of hpMult)', () => {
  assert.ok(Math.abs(tierPlan(KEY, 3).dmgMult - 1.12 ** 2) < 1e-9);
});
