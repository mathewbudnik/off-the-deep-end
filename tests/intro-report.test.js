import { test } from "node:test";
import assert from "node:assert/strict";
import { REPORT, introReportModel } from "../src/ui/intro-report.js";

test("the report says exactly what the design fixed", () => {
  assert.equal(REPORT.header, "STATION 4 · INTAKE LOG");
  assert.equal(REPORT.signal, "Signal: lost");
  assert.equal(REPORT.stamp, "RECEIVED");
  assert.equal(REPORT.issued, "FORM 7 · REV. 32 ISSUED");
  assert.equal(REPORT.open, "Today's job is still open.");
  assert.equal(REPORT.button, "TAKE TODAY'S DIVE");
});

test("the model fills the diver, deck and doses", () => {
  const m = introReportModel({ subject: "6153", dive: 12, reachedDeck: 6, picks: 1 });
  assert.equal(m.diver, "DIVER 6153 · JOB 0012");
  assert.deepEqual(m.lines, ["Reached: deck 6", "Signal: lost", "Dose taken: 1"]);
  assert.equal(m.header, REPORT.header);
  assert.equal(m.stamp, REPORT.stamp);
  assert.equal(m.issued, REPORT.issued);
  assert.equal(m.open, REPORT.open);
  assert.equal(m.button, REPORT.button);
});

test("a skipped intro reports what really happened", () => {
  const m = introReportModel({ subject: "6153", dive: 12, reachedDeck: 1, picks: 0 });
  assert.equal(m.lines[0], "Reached: deck 1");
  assert.equal(m.lines[2], "Dose taken: 0");
});
