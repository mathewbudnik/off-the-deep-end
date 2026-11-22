import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS, getAugment } from "../src/augments.js";
import { buildDay } from "../src/daily.js";
import { dayKey, mulberry } from "../src/rng.js";
import { REACTIONS } from "../src/reactions.js";
import { linkedIds, counterIds, reelOffers, podOffers, rewardOffers, fitsReel } from "../src/offers.js";

const keys = (n) => Array.from({ length: n }, (_, i) => dayKey(new Date(2026, 0, 1 + i)));
const ownedOf = (picks) => { const m = new Map(); for (const id of picks) m.set(id, (m.get(id) || 0) + 1); return m; };

// A seeded random pick path: up to `len` picks, following the real offer flow (reel n offers, take a random one).
function path(day, rnd, len) {
  const picks = [day.draft[0]];
  for (let n = 1; n <= len; n++) {
    const offers = reelOffers(day, picks, n, ownedOf(picks));
    if (!offers.length) break;
    picks.push(offers[Math.floor(rnd() * offers.length)]);
  }
  return picks;
}

test("same day + same picks give identical reel offers", () => {
  const day = buildDay("2026-10-24"), picks = [day.draft[0], "needle-nose"];
  assert.deepEqual(reelOffers(day, picks, 2, ownedOf(picks)), reelOffers(day, picks, 2, ownedOf(picks)));
});

test("different picks give (usually) different offers", () => {
  let differ = 0;
  for (const key of keys(20)) {
    const day = buildDay(key), a = [day.draft[0]], b = [day.draft[1]];
    const x = reelOffers(day, a, 1, ownedOf(a)).join(), y = reelOffers(day, b, 1, ownedOf(b)).join();
    if (x !== y) differ++;
  }
  assert.ok(differ > 15, `only ${differ} differ`);
});

test("reel never offers duplicates, level-3 ids, or unknown ids", () => {
  const rnd = mulberry(7);
  for (const key of keys(30)) {
    const day = buildDay(key);
    for (let p = 0; p < 50; p++) {
      const picks = path(day, rnd, 5), owned = ownedOf(picks);
      for (let n = 1; n <= 5; n++) {
        const o = reelOffers(day, picks, n, owned);
        assert.ok(o.length <= 3);
        assert.equal(new Set(o).size, o.length, "duplicate");
        for (const id of o) { assert.ok(getAugment(id), `unknown ${id}`); assert.ok((owned.get(id) || 0) < 3, `L3 ${id}`); }
      }
    }
  }
});

test("returns fewer than 3 when the pool is exhausted", () => {
  const day = buildDay("2026-10-24"), owned = new Map(AUGMENTS.map((a) => [a.id, 3]));
  assert.deepEqual(reelOffers(day, [], 1, owned), []);
  assert.deepEqual(podOffers(day, [], 1, 0, owned), []);
  assert.deepEqual(rewardOffers(day, [], "e1", owned), []);
  const almost = new Map(owned); almost.set(AUGMENTS[0].id, 2);
  assert.deepEqual(reelOffers(day, [], 1, almost), [AUGMENTS[0].id]);
});

test("linkedIds: reaction partners and shared non-kinetic elements, never owned L3", () => {
  const l = linkedIds(new Map([["boing-bullets", 1]]));
  assert.ok(l.has("pocket-boom"), "reaction partner");
  assert.ok(l.has("black-hole-burps"), "gravity sibling");
  assert.ok(!l.has("rage-juice"), "kinetic is not an element link");
  const l3 = linkedIds(new Map([["boing-bullets", 3]]));
  assert.ok(!l3.has("boing-bullets"));
  assert.ok(l3.has("black-hole-burps"));
  assert.equal(linkedIds(new Map([["rage-juice", 1]])).has("bullet-hose-gland"), true, "rage-juice reaction partner (sugar-rush)");
  assert.equal(linkedIds(new Map()).size, 0);
});

test("counterIds are exactly the ids strong against the boss layer", () => {
  const c = counterIds("2026-01-05", 0); // a Monday -> sentinel, layer 0 = plating -> radiation
  assert.ok(c.has("bloodlust-meter"));
  assert.ok(!c.has("smoldering-spit"));
  assert.ok(!c.has("rage-juice"));
});

test("slot lean: with an owned reaction half, a linked id shows in >= 80% of 200 reels", () => {
  const day = buildDay("2026-10-24");
  let hit = 0;
  for (let i = 0; i < 200; i++) {
    const picks = ["boing-bullets", ...(i % 2 ? ["rage-juice"] : []), ...Array(Math.floor(i / 4) % 3).fill("beefcake-gland")];
    const owned = ownedOf(picks), linked = linkedIds(owned);
    const o = reelOffers(day, [...picks, "x" + i], 1 + (i % 5), owned);
    if (o.some((id) => linked.has(id))) hit++;
  }
  assert.ok(hit >= 160, `${hit}/200`);
});

test("pod and reward offers: distinct, valid, seeded, linked lean", () => {
  const day = buildDay("2026-10-24"), picks = [day.draft[0]], owned = ownedOf(picks);
  for (const o of [podOffers(day, picks, 2, 0, owned), rewardOffers(day, picks, "e3", owned)]) {
    assert.equal(o.length, 3);
    assert.equal(new Set(o).size, 3);
    for (const id of o) assert.ok(getAugment(id));
    assert.ok(o.some((id) => linkedIds(owned).has(id)));
  }
  assert.deepEqual(podOffers(day, picks, 2, 0, owned), podOffers(day, picks, 2, 0, owned));
  assert.notDeepEqual(podOffers(day, picks, 2, 0, owned), podOffers(day, picks, 2, 1, owned));
});

test("counter guarantee on every path: reels 1, 2, 3 hold a counter for layers 0, 1, 2 when the reel's tier has one", () => {
  const rnd = mulberry(99);
  for (const key of keys(60)) {
    const day = buildDay(key);
    for (let p = 0; p < 40; p++) {
      const picks = [day.draft[Math.floor(rnd() * 3)]];
      for (let n = 1; n <= 3; n++) {
        const owned = ownedOf(picks), tier = day.reelTiers[n - 1];
        const counters = new Set([...counterIds(day.key, n - 1)].filter((id) => fitsReel(id, tier))); // rarity is power: the reel's tier and below
        const o = reelOffers(day, picks, n, owned);
        if ([...counters].some((id) => (owned.get(id) || 0) < 3)) assert.ok(o.some((id) => counters.has(id)), `${key} reel ${n} lacks a counter`);
        if (o.length) picks.push(o[Math.floor(rnd() * o.length)]);
      }
    }
  }
});


test("reel offers all fit the day's rarity for that reel (its tier and below; mythic reels only mythics)", () => {
  for (const key of keys(60)) {
    const day = buildDay(key);
    for (let n = 1; n <= 5; n++) {
      const offers = reelOffers(day, [day.draft[0]], n, ownedOf([day.draft[0]]));
      assert.ok(offers.length > 0, `${key} reel ${n}`);
      for (const id of offers) assert.ok(fitsReel(id, day.reelTiers[n - 1]), `${key} reel ${n}: ${id}`);
    }
  }
});

test("the counter guarantee holds within what the reel offers when it fits a counter", () => {
  for (const key of keys(60)) {
    const day = buildDay(key);
    for (let n = 1; n <= 3; n++) {
      const tier = day.reelTiers[n - 1];
      const counters = [...counterIds(key, n - 1)].filter((id) => fitsReel(id, tier));
      if (!counters.length) continue;
      const offers = reelOffers(day, [day.draft[0]], n, ownedOf([day.draft[0]]));
      assert.ok(offers.some((id) => counters.includes(id)), `${key} reel ${n} (${tier})`);
    }
  }
});

test("an exhausted tier offers fewer cards, never another tier", () => {
  const day = buildDay(keys(1)[0]);
  const tier = day.reelTiers[0];
  const owned = new Map(AUGMENTS.filter((a) => a.tier === tier).map((a) => [a.id, 3]));
  const one = AUGMENTS.find((a) => a.tier === tier);
  owned.set(one.id, 1);
  assert.deepEqual(reelOffers(day, [], 1, owned), [one.id]);
});

test("a reel reroll is seeded, fits the reel's tier and skips the cards just shown", () => {
  for (const key of keys(40)) {
    const day = buildDay(key), picks = [day.draft[0]], owned = ownedOf(picks);
    for (let n = 1; n <= 5; n++) {
      const first = reelOffers(day, picks, n, owned);
      const again = reelOffers(day, picks, n, owned, 1, first);
      assert.deepEqual(again, reelOffers(day, picks, n, owned, 1, first), "deterministic");
      for (const id of again) {
        assert.ok(fitsReel(id, day.reelTiers[n - 1]), `${key} reel ${n} reroll: ${id}`);
        assert.ok(!first.includes(id), `${key} reel ${n} reroll repeats ${id}`);
      }
    }
  }
});
