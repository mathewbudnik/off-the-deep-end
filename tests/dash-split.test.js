// Dash split (Mathew 2026-11-12): Fizzy Legs is a plain dash-cooldown card (-15/24/35%), and Bubble Bladder (rare) holds extra dashes,
// 2/3/3 by level. 2026-11-22: Fizzy Legs retired into it, so it also cuts the dash cooldown 15/30/45%. Held dashes come back one at a time, a full cooldown each, main dash first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, refreshStats, update } from "../src/world.js";
import { getAugment, buildStats, baseStats, dashCharges, DASH_CD_FLOOR } from "../src/augments.js";
import { cardLine } from "../src/ui/augment-copy.js";
import { dashPips } from "../src/render/draw.js";
import { offerable } from "../src/offers.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60, idle = { mx: 0, my: 0, dash: false }, dash = { mx: 0, my: 1, dash: true };
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg ?? ""} ${a} vs ${b}`);
const cdWith = (owned) => buildStats(new Map(owned), 1, { hpFrac: 1 }).dashCd;
const BASE = baseStats().dashCd;

const quiet = (owned) => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map(owned), rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = [];
  refreshStats(w); w.player.hp = w.player.maxHp;
  return w;
};
const step = (w, input = idle) => { w.tierT = 0; update(w, DT, input); };
const run = (w, s) => { for (let i = 0; i < Math.round(s / DT); i++) step(w); };
const tap = (w) => { step(w, dash); step(w); }; // press, then release, so the next press counts
const ready = (w) => (w.dashT > 0 ? 0 : 1) + (w.dashBank ?? 0);

test("Fizzy Legs is a common dash-cooldown card: -15/30/45% by level, no held dashes", () => {
  const a = getAugment("fizzy-legs");
  assert.equal(a.tier, "common");
  assert.equal(a.charges, undefined);
  near(cdWith([["fizzy-legs", 1]]), BASE * 0.85, "L1");
  near(cdWith([["fizzy-legs", 2]]), BASE * 0.7, "L2");
  near(cdWith([["fizzy-legs", 3]]), BASE * 0.55, "L3");
  assert.equal(dashCharges(new Map([["fizzy-legs", 3]])), 1);
  assert.equal(cardLine("fizzy-legs", 0), "-15% dash cooldown");
  assert.equal(cardLine("fizzy-legs", 2), "Lv2→Lv3: -30→45% dash cooldown");
});

test("Bubble Bladder is rare and offered: 2/3/3 dashes held, -15/30/45% cooldown (Fizzy Legs folded in, 2026-11-22)", () => {
  const a = getAugment("bubble-bladder");
  assert.equal(a.tier, "rare");
  assert.ok(!a.retired);
  assert.ok(offerable(a.id, new Map()), "in the pools");
  assert.equal(getAugment("fizzy-legs").retired, true, "merged into Bubble Bladder");
  assert.deepEqual([1, 2, 3].map((l) => dashCharges(new Map([["bubble-bladder", l]]))), [2, 3, 3]);
  near(cdWith([["bubble-bladder", 1]]), BASE * 0.85);
  near(cdWith([["bubble-bladder", 2]]), BASE * 0.7);
  near(cdWith([["bubble-bladder", 3]]), Math.max(DASH_CD_FLOOR, BASE * 0.55), "L3 sits on the dash floor");
  assert.equal(cardLine("bubble-bladder", 0), "Hold 2 dashes, -15% dash cooldown");
  assert.equal(cardLine("bubble-bladder", 1), "Lv1→Lv2: Hold 2→3 dashes, -15→30% dash cooldown");
  assert.equal(cardLine("bubble-bladder", 2), "Lv2→Lv3: Hold 3 dashes, -30→45% dash cooldown");
});

test("both at L3 stop at the dash floor, which stays above the longest dash i-frames", async () => {
  const { DASH_THROUGH_IFRAMES } = await import("../src/world.js");
  assert.ok(DASH_CD_FLOOR > DASH_THROUGH_IFRAMES);
  near(cdWith([["fizzy-legs", 3], ["bubble-bladder", 3]]), DASH_CD_FLOOR);
});

test("held dashes: spend them back to back, then they refill one at a time, a cooldown each", () => {
  for (const [lvl, n] of [[1, 2], [2, 3], [3, 3]]) {
    const w = quiet([["bubble-bladder", lvl]]);
    const cd = w.stats.dashCd;
    run(w, cd * n + 0.1); // start full
    assert.equal(ready(w), n, `L${lvl} starts with ${n}`);
    const before = w.dashCount, t0 = w.t; // the main dash's cooldown starts on the first press
    for (let i = 0; i < n; i++) tap(w);
    assert.equal(w.dashCount - before, n, `L${lvl}: ${n} dashes back to back`);
    assert.equal(ready(w), 0);
    tap(w);
    assert.equal(w.dashCount - before, n, "an empty bladder does not dash");
    for (let k = 1; k <= n; k++) {
      const due = t0 + k * cd;
      run(w, due - w.t - 3 * DT);
      assert.equal(ready(w), k - 1, `L${lvl}: charge ${k} not back early`);
      run(w, 6 * DT);
      assert.equal(ready(w), k, `L${lvl}: charge ${k} back after one cooldown`);
    }
    run(w, cd * 2);
    assert.equal(ready(w), n, "never more than it holds");
  }
});

test("without the bladder, one dash and the old bar", () => {
  const w = quiet([["fizzy-legs", 3]]);
  run(w, 2);
  tap(w);
  assert.equal(ready(w), 0);
  assert.equal(dashPips(w), null, "the single-dash bar, not pips");
});

test("dashPips: one pip per held dash, the next one filling, a dead diver shows none", () => {
  const w = quiet([["bubble-bladder", 2]]);
  const cd = w.stats.dashCd;
  run(w, cd * 3 + 0.1);
  assert.deepEqual(dashPips(w), { n: 3, have: 3, k: null });
  tap(w); tap(w);
  let m = dashPips(w);
  assert.equal(m.n, 3); assert.equal(m.have, 1); assert.ok(m.k >= 0 && m.k < 0.1);
  run(w, cd / 2);
  m = dashPips(w);
  assert.equal(m.have, 1); assert.ok(Math.abs(m.k - 0.5) < 0.06, `half full: ${m.k}`); // the taps' frames count too, more of a shorter cooldown
  w.player.hp = 0;
  assert.equal(dashPips(w), null);
});
