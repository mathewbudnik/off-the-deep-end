// Slice R1 of docs/2026-11-09-item-rework-plan.md: one card per mechanic. Duplicates fold into their partner's levels;
// retired cards stay readable as data but are never offered.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS, getAugment, hookAt, statsAt, buildStats, factorFor } from "../src/augments.js";
import { offerable, reelOffers, podOffers, rewardOffers, linkedIds } from "../src/offers.js";
import { REACTIONS, activeReactions } from "../src/reactions.js";
import { composeShotSpec } from "../src/shots.js";
import { buildDay } from "../src/daily.js";
import { cardLine } from "../src/ui/augment-copy.js";

export const RETIRED = ["chain-gang-grin", "skewer-storm", "ricochet-rapture", "pilot-light", "revenge-pinata", "volcano-burp", "phase-stomp",
  "overcharged-spleen", "wrecking-skull", "crit-cathedral", "kill-spree-fever", "level-up-lunacy", "veterans-itch", "prism-splitter",
  // the 2026-11-22 cut
  "fizzy-legs", "barnacle-orbit", "drone-dock", "quake-boots", "barnacle-boots", "slip-wake", "plant-and-charge", "retaliation-gland", "rewind-rift"];
const hook = (id) => getAugment(id).hooks[0];

test("retired cards stay readable as data (history, the archive, old saves)", () => {
  for (const id of RETIRED) {
    const a = getAugment(id);
    assert.ok(a, id);
    assert.equal(a.retired, true, id);
  }
  assert.equal(AUGMENTS.filter((a) => !a.retired).length, 65 - RETIRED.length); // + 11 defence and ally cards (ported 2026-11-19), + Battle Scars (item pass I2c), + Healer Drone (2026-11-11), + Bubble Bladder (2026-11-12)
});

test("no offer pool ever holds a retired card", () => {
  const owned = new Map([["rusty-hook", 1], ["daisy-zapper", 1], ["needle-nose", 2]]);
  for (const id of RETIRED) assert.equal(offerable(id, owned), false, id);
  for (const id of RETIRED) assert.ok(!linkedIds(new Map([["echo-of-violence", 1], ["black-hole-burps", 1], ["shadow-legion", 1]])).has(id), id);
  for (let d = 1; d <= 28; d++) {
    const day = buildDay(`2026-11-${String(d).padStart(2, "0")}`);
    for (let n = 1; n <= 5; n++) for (let roll = 0; roll < 3; roll++)
      for (const id of reelOffers(day, [], n, new Map(), roll)) assert.ok(!RETIRED.includes(id), `reel ${n} on day ${d}: ${id}`);
    for (let t = 1; t <= 5; t++) for (const id of podOffers(day, [], t, 0, new Map())) assert.ok(!RETIRED.includes(id), `pod: ${id}`);
    for (const id of rewardOffers(day, [], "e1", new Map())) assert.ok(!RETIRED.includes(id), `reward: ${id}`);
  }
});

test("merged cards grow through the absorbed cards' numbers by level", () => {
  assert.deepEqual([1, 2, 3].map((l) => hookAt(hook("needle-nose"), l).reach), [200, 260, 340]); // longer since the 2026-11-12 playtest
  assert.deepEqual([1, 2, 3].map((l) => hookAt(hook("boing-bullets"), l).n), [1, 3, 5]);
  assert.deepEqual([1, 2, 3].map((l) => hookAt(hook("daisy-zapper"), l).n), [1, 3, 5]);
  const read = (h, k) => [1, 2, 3].map((l) => hookAt(h, l)[k]); // a merged card's numbers are exact: no level factor on top
  assert.deepEqual(read(hook("smoldering-spit"), "dps"), [5, 12, 22]); // tuning pass 2026-11-19
  assert.deepEqual(read(hook("pocket-boom"), "dmgMult"), [1.4, 2.6, 4.5]);
  assert.deepEqual([1, 2, 3].map((l) => hookAt(hook("pocket-boom"), l).radius), [60, 90, 130]);
  assert.deepEqual([1, 2, 3].map((l) => hookAt(hook("quake-boots"), l).radius), [80, 120, 170]);
  const stat = (id, k) => [1, 2, 3].map((l) => statsAt(getAugment(id), l)[k]);
  assert.equal(factorFor(getAugment("pocket-boom"), 3), 1, "merged cards skip the level factor");
  assert.equal(factorFor(getAugment("frostbite-fang"), 3), 2.6, "other cards keep it");
  assert.deepEqual(stat("lucky-tooth", "crit"), [0.12, 0.2, 0.26]);
  assert.equal(hookAt(hook("frostbite-fang"), 3), hook("frostbite-fang"), "a card without levels is unchanged");
});

test("the levels reach the shot and the stats", () => {
  assert.deepEqual([1, 2, 3].map((l) => composeShotSpec(new Map([["boing-bullets", l]])).bounce), [1, 3, 5]);
  const crit = (l) => buildStats(new Map([["lucky-tooth", l]]), 1).crit;
  assert.ok(crit(1) < crit(2) && crit(2) < crit(3));
  assert.ok(Math.abs(crit(3) - (buildStats(new Map(), 1).crit + 0.26)) < 1e-9, "L3 adds +26% crit");
});

test("cards show the next level's real numbers", () => {
  assert.match(cardLine("needle-nose", 1), /200→260/);
  assert.match(cardLine("pocket-boom", 2), /→/);
  assert.match(cardLine("rage-juice", 1), /→/);
});

test("no reaction needs a retired card, and no two reactions share a pair at the same level", () => {
  for (const r of REACTIONS) for (const id of r.needs) assert.ok(!RETIRED.includes(id), `${r.id} needs ${id}`);
  const seen = new Map();
  for (const r of REACTIONS) {
    const key = [...r.needs].sort().join("+") + "@" + (r.minLevel ?? 1);
    assert.ok(!seen.has(key), `${r.id} duplicates ${seen.get(key)}`);
    seen.set(key, r.id);
    assert.notEqual(r.needs[0], r.needs[1], r.id);
  }
});

test("a pair's big reaction replaces its small one once both cards are level 2", () => {
  const ids = (m) => activeReactions(m).map((r) => r.id);
  const low = new Map([["boing-bullets", 1], ["pocket-boom", 3]]), top = new Map([["boing-bullets", 2], ["pocket-boom", 2]]);
  assert.ok(ids(low).includes("pinball-blast") && !ids(low).includes("pinball-apocalypse"));
  assert.ok(ids(top).includes("pinball-apocalypse") && !ids(top).includes("pinball-blast"));
  for (const [small, big] of [["dead-eye", "perfect-storm"], ["phantom-quake", "eclipse"]]) {
    const r = REACTIONS.find((x) => x.id === big);
    assert.equal(r.minLevel, 2); assert.equal(r.supersedes, small);
  }
});

// Rarity is power (Hades: the same boon comes Common, Rare or Epic; Mathew 2026-11-09).
import { fitsReel, offerGain, reelCard } from "../src/offers.js";
import { takePick, createWorld } from "../src/world.js";
import { mulberry } from "../src/rng.js";

test("a reel offers cards of its own rarity and below, never mythics outside mythic reels", () => {
  assert.ok(fitsReel("needle-nose", "prismatic") && fitsReel("needle-nose", "rare") && fitsReel("needle-nose", "common"));
  assert.ok(!fitsReel("quake-boots", "common"), "a rare card never shows in a common reel");
  assert.ok(!fitsReel("echo-of-violence", "prismatic") && fitsReel("echo-of-violence", "mythic"));
  assert.ok(!fitsReel("needle-nose", "mythic"), "mythic reels stay mythic");
  for (let d = 1; d <= 28; d++) {
    const day = buildDay(`2026-11-${String(d).padStart(2, "0")}`);
    for (let n = 1; n <= 5; n++) for (const id of reelOffers(day, [], n, new Map())) assert.ok(fitsReel(id, day.reelTiers[n - 1]), `day ${d} reel ${n}: ${id}`);
  }
});

test("a card two or more rarities below its reel arrives one level ahead (one extra level at most, for balance)", () => {
  assert.equal(offerGain("common", "common"), 1);
  assert.equal(offerGain("common", "rare"), 1, "one rarity down: no extra level (balance, 2026-11-09)");
  assert.equal(offerGain("common", "prismatic"), 2, "two rarities down: one extra level, never more");
  assert.equal(offerGain("rare", "prismatic"), 1);
  assert.equal(offerGain("mythic", "mythic"), 1);
  const day = buildDay("2026-11-09");
  const w = createWorld(day, new Map(), mulberry(1));
  takePick(w, "reel", ["pocket-boom"], "pocket-boom", 2);
  assert.equal(w.owned.get("pocket-boom"), 2);
  takePick(w, "reel", ["needle-nose"], "needle-nose", 2);
  takePick(w, "reel", ["needle-nose"], "needle-nose", 2);
  assert.equal(w.owned.get("needle-nose"), 3, "levels cap at 3");
});

test("the reel card carries the reel's rarity and its level gain for the screen", () => {
  const day = { ...buildDay("2026-11-09"), reelTiers: ["prismatic", "common", "rare", "rare", "prismatic"] };
  assert.deepEqual(reelCard(day, 1, "pocket-boom"), { id: "pocket-boom", tier: "prismatic", gain: 2 });
  assert.deepEqual(reelCard(day, 2, "pocket-boom"), { id: "pocket-boom", tier: "common", gain: 1 });
  assert.match(cardLine("pocket-boom", 0, 2), /^Lv2: /);
  assert.match(cardLine("needle-nose", 1, 3), /^Lv1→Lv3: .*200→340/);
});
