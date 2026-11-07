import { test } from "node:test";
import assert from "node:assert/strict";
import { inkLength, isSigned, SIGNED_MIN_INK, WAIVER, waiverState, countLine } from "../src/ui/intake.js";
const SCRIBBLE = [[[10, 60], [60, 20], [110, 70], [160, 30]]];

test("ink length sums each stroke's segments", () => {
  assert.equal(inkLength([[[0, 0], [3, 4]]]), 5);
  assert.equal(inkLength([[[0, 0], [3, 4]], [[10, 10], [10, 20]]]), 15);
  assert.equal(inkLength([]), 0);
  assert.equal(SIGNED_MIN_INK, 120);
});

test("a dot cluster is not a signature; one long scribble is", () => {
  const dots = [Array.from({ length: 10 }, (_, i) => [50 + (i % 2), 40 + (i % 3)])];
  assert.ok(!isSigned(dots));
  assert.ok(isSigned([[[10, 60], [60, 20], [110, 70], [160, 30]]]));
});

test("the waiver says exactly what the design fixed", () => {
  assert.equal(WAIVER.header, "ABYSSAL RECOVERY CO. · FORM 7 · REV. 31");
  assert.equal(WAIVER.title, "DIVER RELEASE");
  assert.equal(WAIVER.job, "Recover Dr. A. Vey and compound HV-1 from Station 4.");
  assert.deepEqual(WAIVER.ticks, ["I am not infected.", "I will take what the station's dispensary gives me.", "I understand Station 4 has been sealed since March."]);
  assert.equal(WAIVER.tickLabel, "TICK EACH");
  assert.equal(WAIVER.pay, "Fee, plus the first dose of HV-1.");
  assert.equal(WAIVER.payLabel, "PAYMENT");
  assert.equal(WAIVER.countLabel, "DIVERS ON THIS FORM TODAY");
  assert.equal(WAIVER.sigLabel, "SIGNATURE OF DIVER");
  assert.equal(WAIVER.footer, "Previous revisions of this form are void. Do not ask about revisions 1 to 30.");
});

test("the pad takes ink only once every box is ticked", () => {
  assert.equal(waiverState({ ticks: [true, true, false], strokes: [] }).padEnabled, false);
  assert.equal(waiverState({ ticks: [true, true, true], strokes: [] }).padEnabled, true);
  assert.equal(waiverState({ ticks: [true, true, true], strokes: [] }).canEnter, false);
  assert.equal(waiverState({ ticks: [true, true, true], strokes: SCRIBBLE }).canEnter, true);
});

test("unticking a box after signing hides the button", () => {
  assert.equal(waiverState({ ticks: [true, false, true], strokes: SCRIBBLE }).canEnter, false);
});

test("read-only shows everything ticked and always allows back", () => {
  const s = waiverState({ ticks: [false, false, false], strokes: [], readOnly: true });
  assert.deepEqual(s, { padEnabled: false, canEnter: true, ticked: [true, true, true] });
});

test("the count line is hidden without a count", () => {
  assert.equal(countLine(null), null);
  assert.equal(countLine(undefined), null);
  assert.equal(countLine(NaN), null);
  assert.equal(countLine(1204), "1,204");
  assert.equal(countLine(0), "0");
});

test("the old intake copy is gone", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/ui/intake.js", import.meta.url), "utf8");
  for (const gone of ["NEW SUBJECT INTAKE", "Operating the subject", "consent to release", "ADMITTED", "— Dr. V", "Assigned number"]) assert.ok(!src.includes(gone), gone);
});
