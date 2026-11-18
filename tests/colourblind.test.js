// Roadmap 0.5, colour-blind cue: the boss puzzle ("hit each layer with the element that counters it") is solvable in greyscale.
// The fight is rendered through a canvas that keeps only text and font size and throws every colour away; a solver then reads
// each layer's symbol off the HUD, finds the item chip and the hit number with the same symbol, and must land on the counter element.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update } from "../src/world.js";
import { bossForDay, ALL_BOSS_LAYERS } from "../src/bosses.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER } from "../src/waves.js";
import { ELEMENTS, ELEMENT_GLYPHS, LAYER_GLYPHS, counterElement } from "../src/elements.js";
import { draw, computeView } from "../src/render/draw.js";
import { NumberPool, numberText } from "../src/render/numbers.js";
import { elementChip } from "../src/ui/dispensary.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60, idle = { mx: 0, my: 0, dash: false };
const COLOURED = Object.values(ELEMENTS).filter((el) => el !== "kinetic");

// A canvas with no colour: it records what is written and how big, nothing else.
function greyCtx() {
  const seen = [];
  const t = { font: "10px x", fillText(s) { seen.push({ text: String(s), px: parseFloat(/([\d.]+)px/.exec(this.font)?.[1] ?? "0") }); }, measureText: (s) => ({ width: String(s).length * 6 }) };
  return { seen, ctx: new Proxy(t, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { if (k === "font") o.font = v; return true; } }) };
}

// The first day of each strain, from a fixed week.
function strainDays() {
  const days = new Map();
  for (let d = 0; d < 14; d++) {
    const key = new Date(Date.UTC(2026, 9, 24 + d)).toISOString().slice(0, 10);
    const id = bossForDay(key);
    if (!days.has(id)) days.set(id, key);
  }
  return days;
}

function bossFight(key) {
  const day = buildDay(key);
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  startTier(w, FINAL_TIER); skipCue(w);
  w.plan = { ...w.plan, spawnRate: () => 0 };
  w.bonusMaxHp = 1e9;
  for (let i = 0; i < 15 / DT && !(w.enemies.some((e) => e.type === "boss") && w.state === "fight"); i++) { w.player.hp = w.player.maxHp; update(w, DT, idle); }
  return w;
}

test("every coloured element has its own symbol, and each layer wears its counter's", () => {
  const glyphs = COLOURED.map((el) => ELEMENT_GLYPHS[el]);
  assert.equal(new Set(glyphs).size, glyphs.length, `symbols repeat: ${glyphs.join(" ")}`);
  for (const [layer, glyph] of Object.entries(LAYER_GLYPHS)) assert.equal(glyph, ELEMENT_GLYPHS[counterElement(layer)], layer);
});

test("the boss puzzle is solvable in greyscale for every strain: HUD symbol -> item chip -> hit number -> counter element", () => {
  const days = strainDays();
  assert.equal(days.size, Object.keys(ALL_BOSS_LAYERS).length, "the week covers every strain");
  for (const [strain, key] of days) {
    const w = bossFight(key), layers = ALL_BOSS_LAYERS[strain];
    assert.ok(w.enemies.some((e) => e.type === "boss"), `${strain}: the boss is up`);
    w.layerReads = Object.fromEntries(layers.map((l) => [l, "resist"])); // every layer has been read once
    const { ctx, seen } = greyCtx();
    draw(ctx, w, computeView(750, 1280));
    const texts = seen.map((s) => s.text);
    for (const layer of layers) {
      // 1. the HUD: the boss strip's frame for the layer (intel tile and health bar in one, 2026-11-16) names it with its symbol
      const tile = texts.find((t) => t.endsWith(layer.toUpperCase()) && t.length > layer.length);
      assert.ok(tile, `${strain}: the boss strip names ${layer} with a symbol`);
      const glyph = tile.slice(0, tile.length - layer.length).trim();
      assert.ok(glyph.length > 0, `${strain}: ${layer}'s frame wears its symbol`);
      // 2. the item file: exactly one element chip carries that symbol
      const chips = COLOURED.filter((el) => elementChip(el).startsWith(glyph + " "));
      assert.equal(chips.length, 1, `${strain}/${layer}: one item chip wears ${glyph}`);
      // 3. the hit: that element's number wears the same symbol
      assert.ok(numberText({ element: chips[0], amount: 12 }).startsWith(glyph), `${chips[0]}'s hit number wears ${glyph}`);
      // 4. and it is the element that counters the layer
      assert.equal(chips[0], counterElement(layer), `${strain}/${layer}: greyscale reading lands on the counter`);
    }
  }
});

test("in greyscale a strong hit still reads apart from a resisted one: same symbol, different size", () => {
  const pool = new NumberPool();
  pool.spawn({ targetId: 1, amount: 40, element: "plasma", tone: "strong", x: 0, y: 0 });
  pool.spawn({ targetId: 2, amount: 40, element: "plasma", tone: "resist", x: 0, y: 0 });
  const { ctx, seen } = greyCtx();
  pool.draw(ctx);
  const [strong, resist] = seen.filter((s) => s.text.startsWith(ELEMENT_GLYPHS.plasma));
  assert.ok(strong && resist, "both numbers wear the plasma symbol");
  assert.ok(strong.px >= resist.px * 1.5, `strong ${strong.px}px vs resist ${resist.px}px`);
});

test("kinetic hits carry no symbol: kinetic is no layer's counter", () => {
  assert.equal(numberText({ element: "kinetic", amount: 7 }), "7");
  assert.equal(numberText({ amount: 7 }), "7");
});
