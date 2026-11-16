// S7 featured items of the day: three per day, weighted up in every offer, one guaranteed in reel 1.
import test from "node:test";
import assert from "node:assert/strict";
import { buildDay, featuredItems, featuredOf, dayName, FEATURED_TIERS } from "../src/daily.js";
import { reelOffers, podOffers, offerable, fitsReel, FEATURE_WEIGHT } from "../src/offers.js";
import { getAugment } from "../src/augments.js";

const days = (n) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 10, 1) + i * 86400000).toISOString().slice(0, 10));

test("each day features one common, one rare and one prismatic item with no prerequisite, the same for everyone", () => {
  for (const key of days(60)) {
    const f = featuredItems(key);
    assert.deepEqual(f, featuredItems(key), "deterministic");
    assert.deepEqual(f.map((id) => getAugment(id).tier), FEATURED_TIERS);
    for (const id of f) assert.ok(!getAugment(id).retired && !getAugment(id).requires, id);
    assert.deepEqual(buildDay(key).featured, f);
    assert.deepEqual(featuredOf({ key, seedKey: key }), f, "a day built elsewhere still gets its featured items");
  }
  assert.ok(new Set(days(60).map((k) => featuredItems(k)[1])).size >= 8, "the rare (the day's name) varies");
});

test("the day is named after its featured rare", () => {
  const day = buildDay("2026-11-15");
  assert.equal(dayName(day), `${getAugment(day.featured[1]).name} day`);
});

test("reel 1 always shows a featured item when one fits the reel's rarity and the build", () => {
  let checked = 0;
  for (const key of days(120)) {
    const day = buildDay(key);
    if (day.reelTiers[0] === "mythic") continue; // a mythic reel holds only mythics; none is featured
    const owned = new Map([[day.draft[0], 1]]);
    if (!day.featured.some((id) => offerable(id, owned) && fitsReel(id, day.reelTiers[0]))) continue; // e.g. Boing Bullets owned shuts a featured Needle Nose
    const offers = reelOffers(day, [day.draft[0]], 1, owned);
    assert.ok(offers.some((id) => day.featured.includes(id)), `${key}: ${offers}`);
    assert.equal(new Set(offers).size, offers.length);
    checked++;
  }
  assert.ok(checked > 100);
});

test("featured items turn up more often than their rarity's other items in later offers", () => {
  let featuredSeen = 0, featuredSlots = 0, otherSeen = 0, otherSlots = 0;
  for (const key of days(150)) {
    const day = buildDay(key), owned = new Map();
    for (let k = 0; k < 4; k++) for (const id of podOffers(day, [key, k], 2, k, owned)) {
      if (getAugment(id).tier !== "common") continue;
      if (day.featured.includes(id)) featuredSeen++; else otherSeen++;
    }
    featuredSlots += 1; otherSlots += 13; // one featured common, the other 13 commons
  }
  const ratio = featuredSeen / featuredSlots / (otherSeen / otherSlots);
  assert.ok(ratio > 1.8 && ratio < FEATURE_WEIGHT + 0.5, `featured common is ${ratio.toFixed(2)}x as likely`);
});
