import { test } from "node:test";
import assert from "node:assert/strict";
import { inkLength, isSigned, SIGNED_MIN_INK } from "../src/ui/intake.js";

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

test("the form's controls line matches input.js: drag on the left to swim, tap on the right to dash", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/ui/intake.js", import.meta.url), "utf8");
  assert.match(src, /Drag on the left to swim\. The gun fires itself\. Tap on the right to dash\./);
  assert.doesNotMatch(src, /Drag to swim\.|Tap to dash\./, "the old wording sent players to the wrong side (2026-11-01 playtest)");
});
