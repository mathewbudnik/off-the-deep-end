import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FONT, font } from "../src/render/type.js";

test("font() builds a canvas font string on the pixel font stack", () => {
  assert.equal(font(20), '700 20px "Pixelify Sans", ui-monospace, monospace');
  assert.equal(font(12, 400), '400 12px "Pixelify Sans", ui-monospace, monospace');
  assert.ok(FONT.startsWith('"Pixelify Sans"'));
});

test("numbers.js and draw.js contain no hex colour literals", () => {
  for (const f of ["numbers.js", "draw.js", "type.js"]) {
    const src = readFileSync(new URL(`../src/render/${f}`, import.meta.url), "utf8");
    assert.deepEqual(src.match(/#[0-9a-fA-F]{3,8}\b/g), null, f);
  }
});

test("index.html loads Pixelify Sans from Google Fonts", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes("fonts.googleapis.com") && html.includes("Pixelify+Sans"));
});
