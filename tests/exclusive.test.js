// Items that never share a build (offers.js EXCLUSIVE): bounce or lasers (Mathew 2026-11-10).
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXCLUSIVE, offerable, reelOffers, podOffers, rewardOffers } from "../src/offers.js";
import { buildDay } from "../src/daily.js";
import { getAugment } from "../src/augments.js";

const days = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10));

test("the exclusive pair: bounce or lasers (Rewind Rift or Bloodrush went with Rewind Rift's cut, 2026-11-22)", () => {
  assert.deepEqual(EXCLUSIVE, [[["boing-bullets"], ["needle-nose", "deadeye-stance"]]]);
  for (const pair of EXCLUSIVE) for (const side of pair) for (const id of side) assert.ok(getAugment(id), id);
});

test("owning one side shuts the other out of every offer", () => {
  for (const [have, other] of [["boing-bullets", "needle-nose"], ["needle-nose", "boing-bullets"]]) {
    const owned = new Map([[have, 1]]);
    assert.equal(offerable(other, owned), false, `${other} with ${have}`);
    assert.equal(offerable(other, new Map()), true, "still offered to a build without either");
    for (const key of days) {
      const day = buildDay(key);
      for (let n = 1; n <= 5; n++) assert.ok(!reelOffers(day, [have], n, owned).includes(other), `${key} reel ${n}`);
      for (let t = 1; t <= 5; t++) assert.ok(!podOffers(day, [have], t, 0, owned).includes(other), `${key} pod ${t}`);
      assert.ok(!rewardOffers(day, [have], "e1", owned).includes(other), `${key} reward`);
    }
  }
});

test("the bounce-or-lasers pair still holds", () => {
  assert.equal(offerable("needle-nose", new Map([["boing-bullets", 1]])), false);
  assert.equal(offerable("boing-bullets", new Map([["deadeye-stance", 1]])), false);
});
