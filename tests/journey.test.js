import { test } from "node:test";
import assert from "node:assert/strict";
import { streak, nextKey, msUntilNextDay, last28, depthCounts, specimenRecord, totals } from "../src/journey.js";

const recs = (...keys) => keys.map((key) => ({ key }));

test("streak counts back from today, or from yesterday if today not dived", () => {
  const h = recs("2026-10-25", "2026-10-26", "2026-10-27");
  assert.equal(streak(h, "2026-10-27"), 3);
  assert.equal(streak(h, "2026-10-28"), 3); // today still open
  assert.equal(streak(h, "2026-10-29"), 0); // missed the 28th
  assert.equal(streak([], "2026-10-28"), 0);
});

test("nextKey crosses month and year ends", () => {
  assert.equal(nextKey("2026-10-31"), "2026-11-01");
  assert.equal(nextKey("2026-12-31"), "2027-01-01");
  assert.equal(nextKey("2028-02-28"), "2028-02-29");
});

test("msUntilNextDay counts to midnight US Eastern", () => {
  const now = new Date("2026-11-05T04:59:00Z"); // 23:59 EST
  assert.equal(msUntilNextDay(now), 60_000);
});

test("last28 ends on today and marks dived/missed", () => {
  const out = last28(recs("2026-10-28"), "2026-10-28");
  assert.equal(out.length, 28);
  assert.equal(out[27], "dived");
  assert.equal(out[26], "missed");
});

test("depthCounts buckets deaths by floor, boss and clears", () => {
  const h = [{ key: "a", tierReached: 2 }, { key: "b", tierReached: 4 }, { key: "c", tierReached: 6 }, { key: "d", tierReached: 6, cleared: true }];
  assert.deepEqual(depthCounts(h), { f1: 0, f2: 1, f3: 0, f4: 1, f5: 0, boss: 1, clear: 1 });
  assert.equal(depthCounts([{ key: "e", tierReached: 1 }, { key: "f" }]).f1, 2, "a floor-1 death is FL1, not FL2 (polish P9)");
});

test("specimenRecord counts met and down per strain", () => {
  const rec = specimenRecord([{ key: "2026-10-28", cleared: true }, { key: "2026-10-28", cleared: false }]);
  const strain = Object.keys(rec).find((k) => rec[k].met);
  assert.deepEqual(rec[strain], { met: 2, down: 1 });
  assert.equal(Object.keys(rec).length, 7); // every strain is a daily boss since M7
});

test("totals with no dives", () => assert.deepEqual(totals([]), { dives: 0, clearedPct: 0, best: null }));

test("totals: cleared percent and fastest clear", () => {
  const t = totals([{ key: "a", cleared: true, clearTime: 180 }, { key: "b", cleared: true, clearTime: 170 }, { key: "c", cleared: false }, { key: "d", cleared: false }]);
  assert.deepEqual(t, { dives: 4, clearedPct: 50, best: 170 });
});
