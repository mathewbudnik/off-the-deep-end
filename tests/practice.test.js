import { test } from "node:test";
import assert from "node:assert/strict";
import { practiceKey, isPracticeKey } from "../src/practice.js";
import { mulberry } from "../src/rng.js";
import { bossForDay } from "../src/bosses.js";

test("practice keys are real dates before any daily dive", () => {
  const rng = mulberry(42);
  for (let i = 0; i < 1000; i++) {
    const k = practiceKey(rng);
    assert.match(k, /^20(0\d|1\d)-\d\d-\d\d$/);
    assert.ok(k >= "2001-01-01" && k <= "2019-12-31", k);
    assert.doesNotThrow(() => bossForDay(k)); // a valid calendar date
    assert.ok(isPracticeKey(k));
  }
});

test("only pre-launch keys count as practice", () => {
  assert.ok(!isPracticeKey("2026-10-28"));
  assert.ok(!isPracticeKey("2019-02-30"));
  assert.ok(!isPracticeKey("nonsense"));
  assert.ok(!isPracticeKey(null));
});
