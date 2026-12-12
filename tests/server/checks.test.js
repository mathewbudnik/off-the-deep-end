// Cheap checks: every real bot run passes; forged results are rejected, each with its own reason.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRun } from '../../server/src/checks.js';
import { simulateRun } from '../../src/harness.js';
import { AUGMENTS } from '../../src/augments.js';

const NOW = new Date('2026-11-05T15:00:00Z');
const VERSION = 'abc123def456';
const REEL_MENU = 6 * 3; // simulateRun's session adds FINAL_TIER x 3 s of menu time to the run's end

// A game.result (src/game.js finish()) rebuilt from a harness run: runTime is the clear plus endless time, or the session less menu time.
function resultOf(r) {
  const time = r.clearTime != null ? r.clearTime + r.endlessT : r.session - REEL_MENU;
  const result = {
    tierReached: r.tierReached, cleared: r.cleared, build: r.buildIds,
    path: r.path.map((pick) => ({ source: 'reel', offers: [pick], pick })),
    stats: { kills: r.kills, time, levels: r.levels },
  };
  if (r.clearTime != null) result.clearTime = r.clearTime;
  if (r.endlessTier != null) result.endless = { tier: r.endlessTier, bosses: r.bosses };
  return result;
}
const runOf = (result, wallSeconds) => ({ ticket_at: NOW.getTime() - wallSeconds * 1000, sim_version: VERSION, day_version: VERSION, result });

test('every harness bot run passes checkRun', () => {
  const days = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10));
  for (const key of days) for (const strategy of ['synergy', 'firstCard', 'random']) {
    const r = simulateRun(key, strategy, 1);
    const wall = r.session + (r.clearTime != null ? r.endlessT : 0) + 60; // the harness session stops at the clear; endless time is on top
    const verdict = checkRun(runOf(resultOf(r), wall), NOW);
    assert.deepEqual(verdict, { ok: true }, `${key} ${strategy}: ${JSON.stringify(verdict)}`);
  }
});

const ids = AUGMENTS.map((a) => a.id);
const honest = () => ({
  tierReached: 3, cleared: false, build: [ids[0], ids[1]],
  path: [{ source: 'draft', offers: [ids[0]], pick: ids[0] }, { source: 'reel', offers: [ids[1]], pick: ids[1] }],
  stats: { kills: 40, time: 70, levels: { [ids[0]]: 1, [ids[1]]: 1 } },
});

test('an honest run passes', () => {
  assert.deepEqual(checkRun(runOf(honest(), 120), NOW), { ok: true });
});

test('time alive greater than wall time is rejected', () => {
  const v = checkRun(runOf(honest(), 60), NOW);
  assert.deepEqual(v, { ok: false, reason: 'wall_time' });
});

test('tier 20 at 100 s is rejected', () => {
  const r = { ...honest(), tierReached: 6, clearTime: 90, endless: { tier: 20, bosses: 3 } };
  r.stats = { ...r.stats, time: 100 };
  assert.deepEqual(checkRun(runOf(r, 1000), NOW), { ok: false, reason: 'too_fast' });
});

test('the floor time counts main floors and endless floors', () => {
  const at = (tier, time) => {
    const r = { ...honest(), tierReached: Math.min(tier, 6), stats: { ...honest().stats, time } };
    if (tier >= 7) { r.clearTime = 125; r.endless = { tier, bosses: 1 }; }
    return checkRun(runOf(r, 10000), NOW).ok;
  };
  assert.equal(at(6, 125), true); assert.equal(at(6, 124.9), false);
  assert.equal(at(7, 125), true);
  assert.equal(at(9, 175), true); assert.equal(at(9, 174.9), false);
  // boss floors (6, 11, 16) credit nothing: floors 1-5 and 7-10, 12-15, 17 are 14 x 25 s
  assert.equal(at(18, 350), true); assert.equal(at(18, 349.9), false);
});

test('a run with fast endless bosses passes', () => {
  const r = simulateRun('2026-10-06', 'firstCard', 0); // fight plan stage 1 (2026-12-03): 2026-10-01 had no seed in 0-40 past 16; item cut (2026-11-22): 2026-10-01 seed 13; item cut (2026-11-22): seed 1 stopped before 16; balance caps (2026-11-22): 2026-10-21 had no seed in 1-40 past 16; doors parked (2026-11-22): was seed 25, then 1; stronger item levels (2026-11-18): was seed 8; slip wake overhaul: was seed 1; banked pods (viral loop V6, 2026-11-15): 2026-10-24 seed 3 stopped before 16; drone/gunbot/laser pass (2026-11-12): 2026-10-21 seed 1 stopped before endless; item pass I3 (2026-11-11): seed 3 stopped at tier 16; R1 item merge: was 2026-10-24 firstCard 1
  assert.ok(r.endlessTier > 16, `reached ${r.endlessTier}`);
  assert.deepEqual(checkRun(runOf(resultOf(r), r.session + r.endlessT + 60), NOW), { ok: true });
});

test('an unknown id is rejected', () => {
  const r = honest();
  r.build = [ids[0], 'notAnAugment'];
  r.stats.levels = { [ids[0]]: 1, notAnAugment: 1 };
  assert.deepEqual(checkRun(runOf(r, 120), NOW), { ok: false, reason: 'unknown_id' });
});

test('a level of 4 is rejected', () => {
  const r = honest();
  r.stats.levels[ids[0]] = 4;
  assert.deepEqual(checkRun(runOf(r, 120), NOW), { ok: false, reason: 'bad_level' });
});

test('15 augments at level 3 with 6 picks is rejected', () => {
  const r = honest();
  r.build = ids.slice(0, 15);
  r.stats.levels = Object.fromEntries(r.build.map((id) => [id, 3]));
  r.path = r.build.slice(0, 6).map((id) => ({ source: 'reel', offers: [id], pick: id }));
  assert.deepEqual(checkRun(runOf(r, 120), NOW), { ok: false, reason: 'too_many_levels' });
});

test('a reel pick may carry 2 levels (rarity is power), a pod pick only 1', () => {
  const run = (source) => {
    const r = honest();
    r.build = ids.slice(0, 4);
    r.stats.levels = Object.fromEntries(r.build.map((id, i) => [id, i < 3 ? 3 : 2])); // 11 levels
    r.path = r.build.slice(0, 1).map((id) => ({ source: 'draft', offers: [id], pick: id }))
      .concat(ids.slice(4, 9).map((id) => ({ source, offers: [id], pick: id }))); // 1 draft + 5 picks
    return checkRun(runOf(r, 120), NOW);
  };
  assert.deepEqual(run('reel'), { ok: true }); // 1 + 5 x 2 + 1 = 12 >= 11
  assert.deepEqual(run('pod'), { ok: false, reason: 'too_many_levels' }); // 1 + 5 + 1 = 7 < 11
});

test('a run on another sim version than the day row passes the cheap checks (the verifier replays it on its own version)', () => {
  const run = { ...runOf(honest(), 120), sim_version: 'old000000000' };
  assert.deepEqual(checkRun(run, NOW), { ok: true });
});
