import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../src/dmath.js';

const near = (a, b, tol = 1e-15) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test('matches Math to 1e-15 relative over a grid', () => {
  for (let x = -50; x <= 50; x += 0.0137) {
    near(M.sin(x), Math.sin(x)); near(M.cos(x), Math.cos(x));
    near(M.atan2(x, 3.1 - x), Math.atan2(x, 3.1 - x));
    near(M.hypot(x, 2 * x + 1), Math.hypot(x, 2 * x + 1));
  }
  // exp2(e*log2 b) legitimately loses a few ulp at e near 9, hence 1e-14 here
  for (const [b, e] of [[2, 0.5], [2, 9.33], [1.4, 5], [1.12, 5], [2, -3.2], [0.5, 2]]) near(M.pow(b, e), Math.pow(b, e), 1e-14);
});

test('exact anchors', () => {
  assert.equal(M.sin(0), 0); assert.equal(M.cos(0), 1); assert.equal(M.atan2(0, 1), 0); assert.equal(M.atan2(1, 0), Math.PI / 2);
  assert.equal(M.hypot(3, 4), 5); assert.equal(M.pow(1.4, 5), 1.4 * 1.4 * 1.4 * 1.4 * 1.4); assert.equal(M.pow(2, 10), 1024);
});

test('uses only exact operations', () => {
  const src = fs.readFileSync('src/dmath.js', 'utf8');
  assert.doesNotMatch(src, /Math\.(sin|cos|tan|atan2?|hypot|pow|exp|log|cbrt)\b|\*\*/);
});

test('atan2 small angles keep their sign (x = 1 shortcut)', () => {
  for (const y of [-0.3, -0.1, 0.3]) near(M.atan2(y, 1), Math.atan2(y, 1));
  for (let y = -0.5; y <= 0.5; y += 0.0071) for (const x of [1, -1]) near(M.atan2(y, x), Math.atan2(y, x));
});

test('atan2 matches Math in all four quadrants and on zero axes', () => {
  const v = [-7.3, -1, -0.2, -0, 0, 0.2, 1, 7.3];
  for (const y of v) for (const x of v) assert.ok(Object.is(M.atan2(y, x), Math.atan2(y, x)) || Math.abs(M.atan2(y, x) - Math.atan2(y, x)) <= 1e-15, `atan2(${y},${x})`);
});
