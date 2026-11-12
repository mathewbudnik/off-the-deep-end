import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VIEWS, REVIEW } from "../tools/review-views.mjs";

test("every review view has a unique id, a title, a note and a renderer in tools/review.js", () => {
  const src = readFileSync(new URL("../tools/review.js", import.meta.url), "utf8");
  assert.equal(new Set(VIEWS.map((v) => v.id)).size, VIEWS.length);
  for (const v of VIEWS) {
    assert.match(v.id, /^[a-z0-9-]+$/);
    assert.ok(v.title && v.note, v.id);
    assert.ok(new RegExp(`\\n  (async )?"?${v.id}"?\\(\\) \\{`).test(src), `no renderer for ${v.id}`);
  }
  assert.ok(REVIEW.title && REVIEW.changes.length > 0);
});

test("the game never imports the review tool", () => {
  for (const f of ["../src/main.js", "../index.html"]) assert.ok(!/review/.test(readFileSync(new URL(f, import.meta.url), "utf8")), f);
});
