import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PALETTE } from "../src/render/palette.js";

test("PALETTE has the art-spec hexes", () => {
  assert.equal(PALETTE.hero.main, "#7CF5D0");
  assert.equal(PALETTE.danger, "#F4E04D");
  assert.equal(PALETTE.term.panel, "#0E0C26");
  assert.deepEqual(PALETTE.mutant, ["#6F5A86", "#4D3F63", "#5E6B8A", "#CDBFAE", "#B08F8A", "#9C93B5"]);
});

test("draw.js uses no hard-coded warm player colour", () => {
  const src = readFileSync(new URL("../src/render/draw.js", import.meta.url), "utf8");
  assert.ok(!src.includes("#ff8a3d"));
  assert.ok(!src.includes("#ffd84a"));
});
