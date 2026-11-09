import { test } from "node:test";
import assert from "node:assert/strict";
import { REPORT, introReportModel } from "../src/ui/intro-report.js";

test("the report says exactly what the design fixed", () => {
  assert.equal(REPORT.header, "STATION 4 · INTAKE LOG");
  assert.equal(REPORT.signal, "Signal: lost");
  assert.equal(REPORT.stamp, "RECEIVED");
  assert.equal(REPORT.issued, "FORM 7 · REV. 32 ISSUED");
  assert.equal(REPORT.open, "You didn't make it back. The job is still open.");
  assert.equal(REPORT.skipped, "Dive skipped. The job is still open.");
  assert.equal(REPORT.bridgeLabel, "TODAY'S DIVE");
  assert.deepEqual(REPORT.bridge, [
    "Get down six decks, kill the strain and bring Dr. Vey back.",
    "You get one dive a day. Everyone gets the same one.",
    "How deep you get is your score.",
  ]);
  assert.equal(REPORT.button, "TAKE TODAY'S DIVE");
});

test("the model fills the diver and deck", () => {
  const m = introReportModel({ subject: "6153", dive: 12, reachedDeck: 6, picks: 1 });
  assert.equal(m.diver, "DIVER 6153 · ENTRY 012");
  assert.deepEqual(m.lines, ["Reached: deck 6", "Signal: lost", "Items taken: 1"]);
  assert.equal(m.bridge.label, "TODAY'S DIVE");
  assert.deepEqual(m.bridge.lines, REPORT.bridge);
  assert.equal(m.header, REPORT.header);
  assert.equal(m.stamp, REPORT.stamp);
  assert.equal(m.issued, REPORT.issued);
  assert.equal(m.open, REPORT.open);
  assert.equal(m.button, REPORT.button);
});

test("a skipped intro reports what really happened", () => {
  const m = introReportModel({ subject: "6153", dive: 12, reachedDeck: 1, picks: 0 });
  assert.equal(m.lines[0], "Reached: deck 1");
  assert.equal(m.lines[2], "Items taken: 0");
});

test("a skipped intro says it was skipped, not that the diver died", () => {
  assert.equal(introReportModel({ subject: "6153", dive: 12, reachedDeck: 1, picks: 0, skipped: true }).open, REPORT.skipped);
  assert.equal(introReportModel({ subject: "6153", dive: 12, reachedDeck: 1, picks: 0 }).open, REPORT.open);
});
