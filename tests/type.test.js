import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DISPLAY_SCALE, FONT, TEXT_FONT, font } from "../src/render/type.js";

// Pixelify Sans read C as O, G as Q, 2 as 8 and fi as A on phones (2026-11-01 playtest): display text is Jersey 10,
// reading text VT323. font(px) keeps the old Pixelify px sizes and scales them to Jersey 10's smaller glyphs.
test("font() builds a canvas font string on the display font, scaled to Pixelify's old sizes", () => {
  assert.equal(DISPLAY_SCALE, 1.3);
  assert.equal(font(20), '400 26px "Jersey 10", ui-monospace, monospace');
  assert.equal(font(12, 400), '400 16px "Jersey 10", ui-monospace, monospace');
  assert.ok(FONT.startsWith('"Jersey 10"'));
  assert.ok(TEXT_FONT.startsWith('"VT323"'));
});

test("numbers.js and draw.js contain no hex colour literals", () => {
  for (const f of ["numbers.js", "draw.js", "type.js"]) {
    const src = readFileSync(new URL(`../src/render/${f}`, import.meta.url), "utf8");
    assert.deepEqual(src.match(/#[0-9a-fA-F]{3,8}\b/g), null, f);
  }
});

test("index.html loads Jersey 10 from Google Fonts and no longer Pixelify Sans", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes("fonts.googleapis.com") && html.includes("Jersey+10"));
  assert.ok(!html.includes("Pixelify"));
});
