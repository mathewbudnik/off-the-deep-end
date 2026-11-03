// Hades-style prerequisites (design 2026-11-02 V2): a status payoff or spreader is never offered before its starter,
// so it can never be a dead card.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { dayKey } from "../src/rng.js";
import { offerable, reelOffers, podOffers } from "../src/offers.js";

test("status payoffs need a starter: nothing before it, everything after", () => {
  const none = new Map(), rupture = new Map([["rusty-hook", 1]]), toxin = new Map([["toxic-drool", 1]]);
  for (const id of ["plague-pustule", "meltdown-core", "popped-rivets"]) assert.equal(offerable(id, none), false, id);
  for (const id of ["plague-pustule", "meltdown-core", "popped-rivets"]) assert.equal(offerable(id, rupture), true, id);
  assert.equal(offerable("popped-rivets", toxin), false, "Popped Rivets splashes rupture: it needs the rupture starter");
  assert.equal(offerable("meltdown-core", toxin), true);
  for (const id of ["rusty-hook", "toxic-drool", "rage-juice"]) assert.equal(offerable(id, none), true, id);
});

test("no reel or pod ever offers a payoff without its starter", () => {
  const none = new Map();
  for (let d = 0; d < 60; d++) {
    const day = buildDay(dayKey(new Date(2026, 6, 1 + d)));
    for (let n = 1; n <= 5; n++) for (const id of reelOffers(day, [], n, none)) assert.ok(offerable(id, none), `${day.key} reel ${n}: ${id}`);
    for (let t = 1; t <= 5; t++) for (const id of podOffers(day, [], t, 0, none)) assert.ok(offerable(id, none), `${day.key} pod ${t}: ${id}`);
  }
});
