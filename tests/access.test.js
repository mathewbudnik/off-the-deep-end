import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { buildDay } from "../src/daily.js";
import { createWorld } from "../src/world.js";
import { rngFor } from "../src/rng.js";
import { createFx, fxEvents } from "../src/render/fx.js";
import { PALETTE } from "../src/render/palette.js";
import { DEFAULTS, flashOn, loadSettings } from "../src/settings.js";
import { FONT_FAMILIES } from "../src/ui/lab-type.css.js";
import { CREDITS, FONTS } from "../src/ui/credits.js";

// Polish P10: credits and accessibility basics.
test("the credits list every typeface the lab loads, each with its licence file shipped", () => {
  assert.deepEqual(FONTS.map(([f]) => f).sort(), [...FONT_FAMILIES].sort());
  for (const [family, line] of FONTS) {
    assert.match(line, /SIL OFL 1\.1|Apache 2\.0/, family);
    const slug = family.toLowerCase().replace(/ /g, "-");
    assert.ok(existsSync(new URL(`../assets/fonts/LICENSE-${slug}.txt`, import.meta.url)), `LICENSE-${slug}.txt`);
  }
  assert.ok(CREDITS.some((s) => s.rows === FONTS));
  assert.doesNotMatch(JSON.stringify(CREDITS), /\p{Extended_Pictographic}/u);
});

test("flashing off: a kill throws no white pop", () => {
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  const kill = () => ({ x: 100, y: 100, type: "swarmer" });
  const on = createFx(1);
  w.events.kills = [kill()]; fxEvents(on, w);
  assert.equal(on.blasts.filter((b) => b.kind === "pop" && b.colour === PALETTE.flash).length, 1);
  const off = createFx(1);
  off.noFlash = true;
  w.events.kills = [kill()]; fxEvents(off, w);
  assert.equal(off.blasts.filter((b) => b.colour === PALETTE.flash).length, 0);
});

test("flashing off gates both full-screen white fills, and main wires the switches", () => {
  const draw = readFileSync(new URL("../src/render/draw.js", import.meta.url), "utf8");
  const fills = draw.split("\n").filter((l) => /fillStyle = PALETTE\.flash/.test(l) && /fillRect\(0, 0, view\.cw, view\.ch\)/.test(l));
  assert.equal(fills.length, 2, "the death flash and the boss burst");
  for (const l of fills) assert.match(l, /noFlash/);
  const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(main, /fx\.noFlash = !flashOn\(settings\);[^\n]*\n\s*fxEvents\(fx, w\)/, "set before the frame's events become FX");
  assert.match(main, /toggle\("dl-large", settings\.largeText\)/);
  assert.match(main, /onCredits: openCredits/);
});

test("both switches default to the game as it was, and survive a reload", () => {
  assert.equal(DEFAULTS.flashing, true);
  assert.equal(DEFAULTS.largeText, false);
  assert.equal(flashOn({ ...DEFAULTS, flashing: false }), false);
  const m = new Map([["dailylab:settings", JSON.stringify({ flashing: false, largeText: true })]]);
  const s = loadSettings({ getItem: (k) => m.get(k) ?? null });
  assert.deepEqual([s.flashing, s.largeText], [false, true]);
  const css = readFileSync(new URL("../src/ui/settings.js", import.meta.url), "utf8");
  assert.match(css, /html\.dl-large :is\(\.rp-sheet,\.bf-sheet,\.st-sheet,\.ps-sheet,\.in-form\)>\*\{zoom:1\.15\}/, "paper text x1.15");
});
