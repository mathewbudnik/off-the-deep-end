import test from "node:test";
import assert from "node:assert/strict";
import { BOARD_TZ, boardDayKey, msUntilRollover } from "../src/clock.js";

test("the board day is the America/New_York calendar day", () => {
  assert.equal(BOARD_TZ, "America/New_York");
  assert.equal(boardDayKey(new Date("2026-11-05T04:59:59Z")), "2026-11-04"); // EST: midnight = 05:00Z
  assert.equal(boardDayKey(new Date("2026-11-05T05:00:00Z")), "2026-11-05");
  assert.equal(boardDayKey(new Date("2026-07-01T03:59:59Z")), "2026-06-30"); // EDT: midnight = 04:00Z
  assert.equal(boardDayKey(new Date("2026-07-01T04:00:00Z")), "2026-07-01");
});

test("msUntilRollover counts to the next ET midnight, DST days included", () => {
  assert.equal(msUntilRollover(new Date("2026-03-08T05:00:00Z")), 23 * 3600e3); // spring forward: a 23 h day
  assert.equal(msUntilRollover(new Date("2026-11-01T04:00:00Z")), 25 * 3600e3); // fall back: a 25 h day
  assert.equal(msUntilRollover(new Date("2026-11-05T04:59:00Z")), 60e3);
});
