import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, rngFor, shuffle } from '../src/rng.js';

test('dayKey uses local calendar date', () => {
  assert.equal(dayKey(new Date(2026, 9, 24, 23, 59)), '2026-10-24');
});

test('rngFor is deterministic per key and stream', () => {
  const a = rngFor('2026-10-24', 'shop');
  const b = rngFor('2026-10-24', 'shop');
  const first = [a(), a(), a(), a(), a()];
  assert.deepEqual([b(), b(), b(), b(), b()], first);
});

test('rngFor streams differ for the same key', () => {
  const shop = rngFor('2026-10-24', 'shop');
  const lab = rngFor('2026-10-24', 'lab');
  const shopVals = [shop(), shop(), shop(), shop(), shop()];
  const labVals = [lab(), lab(), lab(), lab(), lab()];
  assert.notDeepEqual(labVals, shopVals);
});

test('shuffle is stable for the same seed and does not mutate input', () => {
  const input = [1, 2, 3, 4, 5, 6, 7, 8];
  const copy = input.slice();
  const x = shuffle(rngFor('2026-10-24', 'lab'), input);
  const y = shuffle(rngFor('2026-10-24', 'lab'), input);
  assert.deepEqual(x, y);
  assert.deepEqual(input, copy);
  assert.notEqual(x, input);
});
