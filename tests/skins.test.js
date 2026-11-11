// Own file: it loads diver and skin sheets into the module-level sheet cache (docs/2026-11-10-diver-skins-design.md K1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { applySuit, getSheet, loadAssets } from "../src/render/assets.js";
import { SKIN_SHEETS, getSuit, skinSheet } from "../src/suits.js";
import { unlocksFor } from "../src/feats.js";

const FRAMES = { idle: 6, run: 8, dash: 4, hit: 3 };
const sheet = (file, approved = true) => ({ file: `${file}.png`, frameW: 80, frameH: 80, frames: FRAMES[file.split("_").at(-1)], anchor: [40, 72], slots: [], approved });

test("a worn wardrobe suit with approved art swaps in its own diver sheets, loaded only when worn", async (t) => {
  const loaded = [];
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => [
    ...SKIN_SHEETS.map((b) => sheet(b)),
    ...SKIN_SHEETS.map((b) => sheet(skinSheet("chrome", b))),
    ...SKIN_SHEETS.slice(0, 5).map((b) => sheet(skinSheet("glitch", b))), // glitch's art is unfinished
  ] }));
  Object.defineProperty(globalThis, "Image", { configurable: true, value: class { set src(v) { this._src = v; loaded.push(v); this.onload?.(); } get src() { return this._src; } } });
  t.after(() => { delete globalThis.Image; });
  const src = (n) => getSheet(n).img.src;
  const res = (fn) => new Promise((r) => { const p = fn(); setTimeout(() => r(p), 0); });

  await loadAssets("test-assets/");
  assert.ok(!loaded.some((s) => s.includes("hero/skins/")), "no skin is downloaded at load");
  assert.equal(getSheet(skinSheet("chrome", "hero/diver_s_idle")), null, "skin sheets are not sheets of their own");

  await res(() => applySuit(getSuit("chrome")));
  for (const b of SKIN_SHEETS) assert.match(src(b), new RegExp(`hero/skins/chrome/${b.slice(5)}\\.png$`), b);
  assert.equal(getSheet("hero/diver_s_idle").frames, 6, "frames, anchor and slots stay the base sheet's");
  assert.ok(!loaded.some((s) => s.includes("hero/skins/glitch/")), "only the worn suit's art is downloaded");

  await applySuit(getSuit("glitch"));
  for (const b of SKIN_SHEETS) assert.match(src(b), new RegExp(`/${b}\\.png$`), `${b}: unfinished art falls back to the base sheet`);
  await applySuit(getSuit("chrome"));
  assert.match(src("hero/diver_e_run"), /hero\/skins\/chrome\//);
  await applySuit(getSuit("mint"));
  for (const b of SKIN_SHEETS) assert.match(src(b), new RegExp(`/${b}\\.png$`), `${b}: mint restores the art`);
});

test("a retired colourway (worn before the wardrobe) falls back to standard issue", () => {
  for (const suit of ["hazard", "navy", "gold"]) assert.equal(unlocksFor(40000, {}, { suit }).suit, "mint", suit);
  assert.equal(unlocksFor(40000, {}, { suit: "glitch" }).suit, "glitch");
});
