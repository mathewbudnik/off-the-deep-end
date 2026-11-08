import { test } from "node:test";
import assert from "node:assert/strict";
import { canChoose } from "../src/ui/lab.js";

test("canChoose: nothing is chosen while revealing or before holdMs has passed", () => {
  assert.equal(canChoose({ revealing: true, sinceReveal: 9999, holdMs: 0 }), false);
  assert.equal(canChoose({ revealing: false, sinceReveal: 1499, holdMs: 1500 }), false);
  assert.equal(canChoose({ revealing: false, sinceReveal: 1500, holdMs: 1500 }), true);
  assert.equal(canChoose({ revealing: false, sinceReveal: 4000, holdMs: 1500 }), true);
  assert.equal(canChoose({ revealing: false, sinceReveal: 0, holdMs: 0 }), true);
  assert.equal(canChoose({ revealing: false, sinceReveal: -50, holdMs: 0 }), true); // a clock that steps backwards never blocks a daily reel
  assert.equal(canChoose({ revealing: true, sinceReveal: -50, holdMs: 0 }), false);
});
