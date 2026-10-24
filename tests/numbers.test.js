import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDamage, NumberPool } from "../src/render/numbers.js";

test("formatDamage formats small, comma and suffixed numbers", () => {
  assert.equal(formatDamage(999), "999");
  assert.equal(formatDamage(1234), "1,234");
  assert.equal(formatDamage(999_999), "999,999");
  assert.equal(formatDamage(1_250_000), "1.2M");
  assert.equal(formatDamage(3_400_000_000), "3.4B");
  assert.equal(formatDamage(2_000_000_000_000), "2.0T");
  assert.equal(formatDamage(12.6), "13");
});

test("NumberPool spawns, ages out and merges rapid hits on one target", () => {
  const pool = new NumberPool();
  pool.spawn({ targetId: 1, amount: 10, crit: false, source: "hit", x: 5, y: 5 });
  pool.spawn({ targetId: 1, amount: 15, crit: false, source: "hit", x: 5, y: 5 });
  assert.equal(pool.items.length, 1);
  assert.equal(pool.items[0].amount, 25);
  pool.update(0.2);
  pool.spawn({ targetId: 1, amount: 5, crit: false, source: "hit", x: 5, y: 5 });
  assert.equal(pool.items.length, 2);
  pool.spawn({ targetId: 2, amount: 5, crit: true, source: "hit", x: 5, y: 5 });
  assert.equal(pool.items.length, 3);
  pool.update(1);
  assert.equal(pool.items.length, 0);
});

test("formatDamage rounds before choosing the unit", () => {
  assert.equal(formatDamage(999_999.6), "1.0M");
  assert.equal(formatDamage(999_999.4), "999,999");
});
