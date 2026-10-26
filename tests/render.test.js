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

import { parseManifest, slotsFromMarkers, getSheet, drawSprite } from "../src/render/assets.js";
import { frameAt } from "../src/render/anim.js";

test("parseManifest keeps valid entries and drops broken ones", () => {
  const good = { file: "hero/hero_s0_walk.png", frameW: 64, frameH: 64, frames: 6, fps: 12, loop: true, anchor: [32, 60] };
  const m = parseManifest({ sheets: [good, { file: "x.png", frameW: 8, frameH: 8 }, { frameW: 8, frameH: 8, frames: 1 }, null, 7] });
  assert.deepEqual([...m.keys()], ["hero/hero_s0_walk"]);
  assert.equal(m.get("hero/hero_s0_walk").frames, 6);
  assert.deepEqual(m.get("hero/hero_s0_walk").anchor, [32, 60]);
  assert.equal(parseManifest([good]).size, 1);
});

test("parseManifest survives null, a string and an empty object", () => {
  for (const bad of [null, undefined, "nope", {}, 42, [null]]) assert.equal(parseManifest(bad).size, 0);
});

test("slotsFromMarkers finds each key-colour pixel per frame", () => {
  const w = 16, px = new Uint8ClampedArray(w * 8 * 4);
  const put = (x, y, r, g, b) => px.set([r, g, b, 255], (y * w + x) * 4);
  put(3, 1, 255, 0, 0);
  put(12, 5, 0, 0, 255);
  assert.deepEqual(slotsFromMarkers(px, w, 8, 8, 2), [{ helmet: [3, 1] }, { armR: [4, 5] }]);
});

test("frameAt loops and clamps", () => {
  assert.equal(frameAt({ fps: 10, frames: 4, loop: true }, 0.45), 0);
  assert.equal(frameAt({ fps: 10, frames: 4, loop: false }, 0.45), 3);
});

test("getSheet is null before loading and drawSprite returns false", () => {
  assert.equal(getSheet("hero/hero_s0_walk"), null);
  assert.equal(drawSprite({}, "hero/hero_s0_walk", 0, 0, 0), false);
});

test("parseManifest accepts the {version, sprites} object map and ignores unknown keys", () => {
  const e = { file: "hero/hero_s0_idle.png", name: "Hero Diver", frameW: 64, frameH: 64, frames: 1, fps: 6, loop: true, anchor: [32, 60], slots: [{ helmet: [32, 16] }] };
  const m = parseManifest({ version: 1, extra: true, sprites: { "hero/hero_s0_idle.png": e, "bad.png": { file: "bad.png" } } });
  assert.deepEqual([...m.keys()], ["hero/hero_s0_idle"]);
  assert.deepEqual(m.get("hero/hero_s0_idle").slots, [{ helmet: [32, 16] }]);
  assert.equal(m.get("hero/hero_s0_idle").name, undefined);
});

test("parseManifest reads the real assets/manifest.json", () => {
  const m = parseManifest(JSON.parse(readFileSync(new URL("../assets/manifest.json", import.meta.url), "utf8")));
  assert.ok(m.size > 0 && m.has("hero/hero_s0_idle"));
});
