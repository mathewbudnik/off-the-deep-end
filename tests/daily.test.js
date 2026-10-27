import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS } from "../src/augments.js";
import { dayKey } from "../src/rng.js";
import { buildDay, DRAFT_BRANCHES } from "../src/daily.js";
import { counterIds } from "../src/offers.js";

const tierOf = new Map(AUGMENTS.map((a) => [a.id, a.tier]));
const DAYS = 365;

function consecutiveKeys(start, n) {
  const keys = [];
  for (let i = 0; i < n; i++) keys.push(dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  return keys;
}

test("buildDay is identical for the same key", () => {
  assert.deepEqual(buildDay("2026-10-24"), buildDay("2026-10-24"));
});

test("the opening draft is one seeded starter per branch: element, kinetic, defense", () => {
  for (const branch of DRAFT_BRANCHES) for (const id of branch) assert.ok(tierOf.has(id), `unknown id ${id}`);
  const seen = DRAFT_BRANCHES.map(() => new Set());
  for (const key of consecutiveKeys(new Date(2026, 0, 1), 60)) {
    const { draft } = buildDay(key);
    assert.equal(draft.length, 3);
    draft.forEach((id, i) => { assert.ok(DRAFT_BRANCHES[i].includes(id) || (i === 0 && counterIds(key, 0).has(id)), `${id} not in branch ${i} on ${key}`); seen[i].add(id); });
    assert.deepEqual(buildDay(key).draft, draft);
  }
  seen.forEach((s, i) => assert.ok(s.size >= DRAFT_BRANCHES[i].length, `branch ${i} rotates through every starter`));
});

test("seedKey is the original key, or key#k for a rerolled day", () => {
  for (const key of consecutiveKeys(new Date(2026, 0, 1), DAYS)) {
    const { key: k, seedKey } = buildDay(key);
    assert.equal(k, key);
    assert.ok(seedKey === key || new RegExp(`^${key}#\\d+$`).test(seedKey), `bad seedKey ${seedKey} for ${key}`);
  }
});


test("draft has a layer-0 counter on every 2026 day", () => {
  for (const key of consecutiveKeys(new Date(2026, 0, 1), DAYS)) {
    const { draft } = buildDay(key), c = counterIds(key, 0);
    assert.ok(draft.some((id) => c.has(id)), `no counter in draft on ${key}`);
    assert.equal(draft.length, 3);
  }
});
