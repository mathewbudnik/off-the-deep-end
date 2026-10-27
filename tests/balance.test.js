import { test } from "node:test";
import assert from "node:assert/strict";
import { simulateRun } from "../src/harness.js";
import { AUGMENTS } from "../src/augments.js";
import { shopPrice } from "../src/economy.js";
import { ENDLESS_BOSS_EVERY, FINAL_TIER } from "../src/waves.js";

const ENDLESS_CAP = 600; // a god build must die in endless before this many endless seconds
const DAYS = 30, SEEDS = [1, 2, 3], DT = 1 / 20, GOOD = ["greedyCheap", "saveForBig"];
const keyOf = (d) => `2026-10-${String(d).padStart(2, "0")}`;
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const sum = (a) => a.reduce((s, x) => s + x, 0);

// Runs happen lazily inside the tests, once per strategy.
const cache = {};
const runsOf = (strategy) => cache[strategy] ??= SEEDS.flatMap((seed) =>
  Array.from({ length: DAYS }, (_, i) => simulateRun(keyOf(i + 1), strategy, seed, { dt: DT })));
const rate = (rs) => rs.filter((r) => r.cleared).length / rs.length;

test("random rarely clears", { todo: "retuned in fast-loop Task 14" }, () => {
  const r = rate(runsOf("random"));
  assert.ok(r <= 0.03, `random clear rate ${r}`);
});

test("good strategies sometimes clear", { todo: "retuned in fast-loop Task 14" }, () => {
  for (const strategy of GOOD) {
    const r = rate(runsOf(strategy));
    assert.ok(r >= 0.03 && r <= 0.3, `${strategy} clear rate ${r}`);
  }
});

test("good runs end with 6-10 distinct augments", { todo: "retuned in fast-loop Task 14" }, () => {
  const deep = GOOD.map((strategy) => runsOf(strategy).filter((r) => r.tierReached >= 6));
  for (const [i, rs] of deep.entries()) assert.ok(rs.length >= 10, `${GOOD[i]}: only ${rs.length} runs reached tier 6`);
  const m = median(deep.flat().map((r) => r.augments)); // pooled: saveForBig is bimodal (found a prismatic or not), greedyCheap sits high
  assert.ok(m >= 6 && m <= 10, `median augments ${m}`);
});

test("a mythic costs about 2-4 tiers of income", { todo: "retuned in fast-loop Task 14" }, () => {
  const per = GOOD.flatMap(runsOf).filter((r) => r.tierReached >= 5).flatMap((r) => r.earnedByTier.slice(0, 4));
  assert.ok(per.length >= 40, "enough tier samples");
  const income = median(per), mythic = shopPrice(AUGMENTS.find((a) => a.tier === "mythic").id, 4);
  assert.ok(2 * income <= mythic && mythic <= 4 * income, `mythic ${mythic} vs median tier income ${income}`);
});

test("challenge gold is a real share of income", { todo: "retuned in fast-loop Task 14" }, () => {
  const rs = GOOD.flatMap(runsOf);
  const share = sum(rs.map((r) => r.challengeGold)) / sum(rs.map((r) => r.finiteEarned)); // endless has no challenges, so it is excluded
  assert.ok(share >= 0.35 && share <= 0.6, `challenge share ${share}`);
});

test("no augment build is close to maxed", () => {
  for (const r of ["random", ...GOOD].flatMap(runsOf)) {
    const levels = sum(r.build.map((b) => Number(b.split(":")[1])));
    assert.ok(levels < 3 * 12, `build with ${levels} levels: ${r.build.join(" ")}`);
  }
});

test("a god build clears at least 3 of 10 days and dies in endless before 600 s", () => {
  const owned = new Map(AUGMENTS.filter((a) => a.tier === "mythic").map((a) => [a.id, 3]));
  let cleared = 0;
  for (let d = 1; d <= 10; d++) {
    const r = simulateRun(keyOf(d), "greedyCheap", 1, { owned, dt: DT });
    if (!r.cleared) continue;
    cleared++;
    assert.ok(r.endlessT < ENDLESS_CAP, `god build survived ${r.endlessT}s of endless on day ${d}`);
  }
  assert.ok(cleared >= 3, `god build cleared only ${cleared} of 10 days`);
});

test("a god build reaches the first endless boss on at least 3 of 10 days and still dies in endless before 600 s", () => {
  const owned = new Map(AUGMENTS.filter((a) => a.tier === "mythic").map((a) => [a.id, 3]));
  let reached = 0;
  for (let d = 1; d <= 10; d++) {
    const r = simulateRun(keyOf(d), "greedyCheap", 1, { owned, dt: DT });
    if (r.endlessTier >= FINAL_TIER + ENDLESS_BOSS_EVERY) reached++;
    assert.ok(r.endlessT < ENDLESS_CAP, `god build survived ${r.endlessT}s of endless on day ${d}`);
  }
  assert.ok(reached >= 3, `god build reached the first endless boss tier on only ${reached} of 10 days`);
});

test("the same run twice gives identical results", () => {
  for (const strategy of ["random", ...GOOD]) {
    assert.deepEqual(simulateRun(keyOf(5), strategy, 2, { dt: DT }), simulateRun(keyOf(5), strategy, 2, { dt: DT }));
  }
});

test("clear means tierReached >= FINAL_TIER and clearTime is set", () => {
  for (const r of ["random", ...GOOD].flatMap(runsOf)) assert.equal(r.cleared, r.tierReached >= FINAL_TIER && r.clearTime != null);
});
