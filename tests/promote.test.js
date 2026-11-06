import { test } from "node:test";
import assert from "node:assert/strict";
import { etHour, promoteDecision } from "../tools/promote.mjs";

test("promoteDecision: an unchanged sim goes live now", () => {
  assert.equal(promoteDecision({ simOnMain: "aaa", simOnLive: "aaa", etHour: 14 }), "now");
});

test("promoteDecision: a changed sim waits outside the rollover hour", () => {
  assert.equal(promoteDecision({ simOnMain: "bbb", simOnLive: "aaa", etHour: 14 }), "wait");
});

test("promoteDecision: a changed sim promotes at ET hour 0", () => {
  assert.equal(promoteDecision({ simOnMain: "bbb", simOnLive: "aaa", etHour: 0 }), "rollover");
});

test("promoteDecision: the rollover window is ET hours 0-2 (a late cron still promotes), and closes at 3", () => {
  assert.equal(promoteDecision({ simOnMain: "bbb", simOnLive: "aaa", etHour: 2 }), "rollover");
  assert.equal(promoteDecision({ simOnMain: "bbb", simOnLive: "aaa", etHour: 3 }), "wait");
});

test("etHour reads the US Eastern hour, 0 at midnight in both EST and EDT", () => {
  assert.equal(etHour(new Date("2026-11-06T05:30:00Z")), 0); // EST, UTC-5
  assert.equal(etHour(new Date("2026-07-01T04:10:00Z")), 0); // EDT, UTC-4
  assert.equal(etHour(new Date("2026-11-06T19:00:00Z")), 14);
});
