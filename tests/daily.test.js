import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS } from "../src/augments.js";
import { dayKey } from "../src/rng.js";
import { reachableReactions } from "../src/reactions.js";
import { FINAL_TIER } from "../src/waves.js";
import { buildDay, rerollOffers, rewardOffers, DRAFT_BRANCHES } from "../src/daily.js";

const tierOf = new Map(AUGMENTS.map((a) => [a.id, a.tier]));
const DAYS = 365;

function consecutiveKeys(start, n) {
  const keys = [];
  for (let i = 0; i < n; i++) keys.push(dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  return keys;
}

const reactionsOf = (day) => reachableReactions([...day.labPool, ...day.shops.flat()]);

test("buildDay is identical for the same key", () => {
  assert.deepEqual(buildDay("2026-10-24"), buildDay("2026-10-24"));
});

test("lab pool has 12 ids: 5 common, 4 rare, 2 prismatic, 1 mythic", () => {
  const day = buildDay("2026-10-24");
  assert.equal(day.labPool.length, 12);
  const counts = {};
  for (const id of day.labPool) counts[tierOf.get(id)] = (counts[tierOf.get(id)] || 0) + 1;
  assert.deepEqual(counts, { common: 5, rare: 4, prismatic: 2, mythic: 1 });
});

test("the opening draft is one seeded starter per branch: element, kinetic, defense", () => {
  for (const branch of DRAFT_BRANCHES) for (const id of branch) assert.ok(tierOf.has(id), `unknown id ${id}`);
  const seen = DRAFT_BRANCHES.map(() => new Set());
  for (const key of consecutiveKeys(new Date(2026, 0, 1), 60)) {
    const { draft } = buildDay(key);
    assert.equal(draft.length, 3);
    draft.forEach((id, i) => { assert.ok(DRAFT_BRANCHES[i].includes(id), `${id} not in branch ${i} on ${key}`); seen[i].add(id); });
    assert.deepEqual(buildDay(key).draft, draft);
  }
  seen.forEach((s, i) => assert.equal(s.size, DRAFT_BRANCHES[i].length, `branch ${i} rotates through every starter`));
});

test("no id repeats inside the lab pool", () => {
  for (const key of consecutiveKeys(new Date(2026, 0, 1), DAYS)) {
    const pool = buildDay(key).labPool;
    assert.equal(new Set(pool).size, pool.length, `repeat on ${key}`);
  }
});

test("shops: FINAL_TIER - 1 shops of 3 distinct real augments", () => {
  const day = buildDay("2026-10-24");
  assert.equal(day.shops.length, FINAL_TIER - 1);
  for (const shop of day.shops) {
    assert.equal(shop.length, 3);
    assert.equal(new Set(shop).size, 3);
    for (const id of shop) assert.ok(tierOf.has(id), `unknown id ${id}`);
  }
});

test("later shops are weighted toward rarer tiers", () => {
  let early = 0;
  let late = 0;
  for (const key of consecutiveKeys(new Date(2026, 0, 1), DAYS)) {
    const day = buildDay(key);
    early += day.shops[0].filter((id) => tierOf.get(id) === "mythic").length;
    late += day.shops[day.shops.length - 1].filter((id) => tierOf.get(id) === "mythic").length;
  }
  assert.ok(late > early, `mythics late ${late} vs early ${early}`);
});

test("mythicPreview is a mythic and appears in a later shop when one does", () => {
  for (const key of consecutiveKeys(new Date(2026, 0, 1), DAYS)) {
    const day = buildDay(key);
    assert.equal(tierOf.get(day.mythicPreview), "mythic", `not mythic on ${key}`);
    const later = day.shops.slice(1).flat().filter((id) => tierOf.get(id) === "mythic");
    if (later.length) assert.ok(later.includes(day.mythicPreview), `preview not in later shop on ${key}`);
  }
});

test("rerollOffers: 3 distinct real augments, same for same (key, tier, n)", () => {
  const a = rerollOffers("2026-10-24", 2, 1);
  assert.deepEqual(rerollOffers("2026-10-24", 2, 1), a);
  assert.equal(a.length, 3);
  assert.equal(new Set(a).size, 3);
  for (const id of a) assert.ok(tierOf.has(id));
});

test("no-dud: every day over 365 consecutive days has at least 2 reachable reactions", () => {
  for (const key of consecutiveKeys(new Date(2026, 0, 1), DAYS)) {
    const day = buildDay(key);
    assert.ok(reactionsOf(day) >= 2, `dud day ${key}`);
  }
});

test("seedKey is the original key, or key#k for a rerolled day", () => {
  for (const key of consecutiveKeys(new Date(2026, 0, 1), DAYS)) {
    const { key: k, seedKey } = buildDay(key);
    assert.equal(k, key);
    assert.ok(seedKey === key || new RegExp(`^${key}#\\d+$`).test(seedKey), `bad seedKey ${seedKey} for ${key}`);
  }
});

test("rewardOffers never includes a level-3 augment", () => {
  const owned = new Map(AUGMENTS.map((a) => [a.id, 3]));
  owned.set(AUGMENTS[0].id, 1);
  owned.set(AUGMENTS[1].id, 2);
  const o = rewardOffers("2026-10-24", 1, owned);
  assert.deepEqual([...o].sort(), [AUGMENTS[0].id, AUGMENTS[1].id].sort());
  const some = new Map([[AUGMENTS[2].id, 3]]);
  for (let n = 1; n < 50; n++) {
    const r = rewardOffers("2026-10-24", n, some);
    assert.equal(r.length, 3);
    assert.equal(new Set(r).size, 3);
    assert.ok(!r.includes(AUGMENTS[2].id));
  }
  assert.deepEqual(rewardOffers("a", 2, some), rewardOffers("a", 2, some));
});
