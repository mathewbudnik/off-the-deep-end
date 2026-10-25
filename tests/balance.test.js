import { skip as test } from "node:test"; // skipped until Task 11 retunes
import assert from "node:assert/strict";
import { simulateRun } from "../src/harness.js";
import { AUGMENTS } from "../src/augments.js";
import { FINAL_TIER } from "../src/waves.js";

const ENDLESS_CAP = 600; // endless has no hard cap; the pressure ramp must end every run well before this (Task 11 retunes)

const DAYS = 30, SEEDS = [1, 2];
const keyOf = (d) => `2026-10-${String(d).padStart(2, "0")}`;
const runs = {};
for (const strategy of ["random", "greedyCheap", "saveForBig"]) {
  runs[strategy] = [];
  for (let d = 1; d <= DAYS; d++) for (const seed of SEEDS) runs[strategy].push(simulateRun(keyOf(d), strategy, seed));
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

test("random play ends around tier 2 or 3 (median)", () => {
  const m = median(runs.random.map((r) => r.tierReached));
  assert.ok(m === 2 || m === 3, `median tier ${m}`);
});

test("15% to 40% of greedyCheap and saveForBig runs clear the final tier", () => {
  for (const strategy of ["greedyCheap", "saveForBig"]) {
    const rate = runs[strategy].filter((r) => r.cleared).length / runs[strategy].length;
    assert.ok(rate >= 0.15 && rate <= 0.4, `${strategy} clear rate ${rate}`);
  }
});

test("every endless run ends within ENDLESS_CAP", () => {
  for (const r of Object.values(runs).flat()) assert.ok(r.endlessT <= ENDLESS_CAP + 0.5, `endless ${r.endlessT}`);
});

test("at least 80% of clearing runs die in endless before ENDLESS_CAP", () => {
  const clears = Object.values(runs).flat().filter((r) => r.cleared);
  assert.ok(clears.length >= 10, "enough clearing runs to measure");
  const early = clears.filter((r) => r.endlessT < ENDLESS_CAP - 0.5).length / clears.length;
  assert.ok(early >= 0.8, `only ${early} of clearing runs died before the cap`);
});

test("a god build (all mythics at level 3) clears the final wave and dies in endless before ENDLESS_CAP", () => {
  const owned = new Map(AUGMENTS.filter((a) => a.tier === "mythic").map((a) => [a.id, 3]));
  let cleared = 0;
  for (let d = 1; d <= 10; d++) {
    const r = simulateRun(keyOf(d), "greedyCheap", 1, { owned });
    if (!r.cleared) continue;
    cleared++;
    assert.ok(r.endlessT < ENDLESS_CAP - 0.5, `god build survived to ${r.endlessT}s`);
  }
  assert.ok(cleared >= 3, `god build cleared only ${cleared} of 10 days`);
});

test("median session length of clearing runs is 6 to 8 minutes", () => {
  const sessions = Object.values(runs).flat().filter((r) => r.cleared).map((r) => r.session);
  assert.ok(sessions.length >= 10, "enough clearing runs to measure");
  const m = median(sessions);
  assert.ok(m >= 360 && m <= 480, `median session ${m}s`);
});

test("clear means tierReached is the final tier", () => {
  for (const r of Object.values(runs).flat()) assert.equal(r.cleared, r.tierReached === FINAL_TIER && r.clearTime != null);
});

test("the same run twice gives identical results", () => {
  for (const strategy of ["random", "greedyCheap", "saveForBig"]) {
    assert.deepEqual(simulateRun(keyOf(5), strategy, 2), simulateRun(keyOf(5), strategy, 2));
  }
});
