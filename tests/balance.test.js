import { test } from "node:test";
import assert from "node:assert/strict";
import { simulateRun } from "../src/harness.js";
import { AUGMENTS } from "../src/augments.js";
import { FINAL_TIER } from "../src/waves.js";
import { dayKey } from "../src/rng.js";

const ENDLESS_CAP = 1800; // a mythic build must still die in endless before this many endless seconds (900 until Mathew 2026-11-17: the limit is soft, strong builds should push deep for the board)
// 90 days x 6 seeds = 540 runs per strategy (was 3 seeds, 270 runs, and before that 90: 2026-11-05, main measured 28% synergy and 10 items
// on seeds 1-3 but 32% and 11 on 900 other runs, so the bounds passed by luck. 540 halves the standard error of the 270-run sample).
const DAYS = 90, SEEDS = [1, 2, 3, 4, 5, 6], DT = 1 / 20;
const keyOf = (d) => `2026-10-${String(d).padStart(2, "0")}`;
const sampleKey = (i) => dayKey(new Date(2026, 6, 1 + i)); // 2026-07-01 onwards
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const sum = (a) => a.reduce((s, x) => s + x, 0);

// Runs happen lazily inside the tests, once per strategy.
const cache = {};
const runsOf = (strategy) => cache[strategy] ??= SEEDS.flatMap((seed) =>
  Array.from({ length: DAYS }, (_, i) => simulateRun(sampleKey(i), strategy, seed, { dt: DT })));
const rate = (rs) => rs.filter((r) => r.cleared).length / rs.length;

// Floor 0.01 (was 0.02): Mathew 2026-11-15, the harder bosses: "your average mom playing the game probably can't beat the boss. It
// shouldn't." A blind random drafter clearing about 1 day in 50 is that target, not a regression (tools/boss_skill.mjs: casual 10%).
test("random clears now and then, and almost never dies on floor 1", () => {
  const rs = runsOf("random"), r = rate(rs);
  assert.ok(r >= 0.01 && r <= 0.15, `random clear rate ${r}`);
  const f1 = rs.filter((x) => !x.cleared && x.tierReached === 1).length / rs.length;
  assert.ok(f1 < 0.1, `random floor 1 deaths ${f1}`);
});

// Floor 0.07 (was 0.15): re-baselined by Mathew 2026-11-01 on the 270-run sample, where the pre-slice-2 game clears 10.0%
// (the old 30-day sample read 16.7%). 0.07 is about 1.7 standard errors under that baseline. Ceiling 0.35 accommodated 688482c survival logic;
// 0.45 (was 0.35): Mathew 2026-11-12, the low-heart rework (Desperado Dose, Last Gasp Glory) is meant to be borderline game-breaking.
test("synergy sometimes clears", () => {
  const r = rate(runsOf("synergy"));
  assert.ok(r >= 0.07 && r <= 0.45, `synergy clear rate ${r}`);
});

// Drafting for combos must matter. Since the 2026-11-01 cut there are no dead picks, so a blind draft clears about as often;
// the skill shows in the build instead (Mathew, 2026-11-01): more reactions found and a deeper run than blind picking.
const mean = (rs, f) => sum(rs.map(f)) / rs.length;
test("drafting for combos finds 1.5x the reactions of blind picking and gets further", () => {
  const syn = runsOf("synergy"), blind = runsOf("firstCard");
  const rs = mean(syn, (r) => r.reactionIds.length), rb = mean(blind, (r) => r.reactionIds.length);
  assert.ok(rs >= 1.5 * rb, `reactions per run: synergy ${rs} vs firstCard ${rb}`);
  const ts = mean(syn, (r) => r.tierReached), tb = mean(blind, (r) => r.tierReached);
  assert.ok(ts > tb, `mean tier reached: synergy ${ts} vs firstCard ${tb}`);
});

test("good runs end with 6-11 distinct augments", () => { // 11 (was 10): Mathew 2026-11-12, low-heart runs live longer and draft more
  const deep = runsOf("synergy").filter((r) => r.tierReached >= 5);
  assert.ok(deep.length >= 10, `only ${deep.length} synergy runs reached tier 5`);
  const m = median(deep.map((r) => r.augments));
  assert.ok(m >= 6 && m <= 11, `median augments ${m}`);
});

test("a cleared run lasts 170-220 s of fight time", () => { // 170 (was 180): Mathew 2026-10-28, after the area-damage nerf; 220 (was 210): Mathew 2026-11-06, for the seven-boss rotation (M7)
  const cleared = runsOf("synergy").filter((r) => r.cleared);
  assert.ok(cleared.length >= 5, `only ${cleared.length} cleared runs`);
  const m = median(cleared.map((r) => r.clearTime));
  assert.ok(m >= 170 && m <= 220, `median clear time ${m}`);
});

// Under 39 levels (13 per augment; was 36, 12): raised by Mathew 2026-11-05 after M6's daily mutations moved one firstCard
// endless run from 30 to 37 levels by chance; before M6 another run already sat at 35. Under 42 (14 per augment; was 39): Mathew
// 2026-11-12, the low-heart rework carries synergy runs deeper into endless (one hit 39). The daily only since Mathew 2026-11-17: strong builds are
// meant to push deep into endless, where every floor keeps adding levels, so a maxed build out there is the reward.
test("no augment build is close to maxed", () => {
  for (const r of ["random", "synergy", "firstCard"].flatMap(runsOf).filter((x) => !x.endlessT)) {
    const levels = sum(r.build.map((b) => Number(b.split(":")[1])));
    assert.ok(levels < 3 * 14, `build with ${levels} levels: ${r.build.join(" ")}`);
  }
});

test("endless still ends: a god build dies before 1800 s of endless", () => {
  const owned = new Map(AUGMENTS.filter((a) => a.tier === "mythic").map((a) => [a.id, 3]));
  for (let d = 1; d <= 10; d++) {
    const r = simulateRun(keyOf(d), "synergy", 1, { owned, dt: DT });
    assert.ok(r.endlessT < ENDLESS_CAP, `god build survived ${r.endlessT}s of endless on day ${d}`);
  }
});

test("the same run twice gives identical results", () => {
  for (const strategy of ["random", "synergy", "firstCard"]) {
    assert.deepEqual(simulateRun(keyOf(5), strategy, 2, { dt: DT }), simulateRun(keyOf(5), strategy, 2, { dt: DT }));
  }
});

test("clear means tierReached >= FINAL_TIER and clearTime is set", () => {
  for (const r of ["random", "synergy", "firstCard"].flatMap(runsOf)) assert.equal(r.cleared, r.tierReached >= FINAL_TIER && r.clearTime != null);
});
