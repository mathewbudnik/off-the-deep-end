// The corner-panel HUD (visual overhaul V4): what each panel shows comes from real game data.
import test from "node:test";
import assert from "node:assert/strict";
import { PANEL_L, PANEL_R, PANEL_BOTTOM, HEART_WELL, elementGauges, xpFrac, depthFuses, leftPanelBottom } from "../src/render/hud-panels.js";
import { AUGMENT_ELEMENT_MAP } from "../src/elements.js";
import { layerCurve } from "../src/combat.js";
import { xpForLevel } from "../src/progression.js";
import { STRIP, HUD_ROW_H } from "../src/render/draw.js";
import { HUD_BAND } from "../src/render/camera.js";

const byElement = () => {
  const by = {};
  for (const [id, el] of Object.entries(AUGMENT_ELEMENT_MAP)) (by[el] ??= []).push(id);
  return by;
};
const owning = (counts) => {
  const by = byElement(), owned = new Map();
  for (const [el, n] of Object.entries(counts)) by[el].slice(0, n).forEach((id) => owned.set(id, 1));
  return owned;
};

test("the panels sit in the top corners, clear of the pause key, with everything else under them", () => {
  assert.ok(PANEL_L.x >= 0 && PANEL_L.x + PANEL_L.w < PANEL_R.x, "the panels never touch");
  assert.ok(PANEL_R.x + PANEL_R.w <= 302, "the pause key owns the corner past x 302");
  assert.ok(HEART_WELL.y >= PANEL_L.y && HEART_WELL.y + HEART_WELL.h < PANEL_BOTTOM);
  assert.equal(HUD_ROW_H, PANEL_BOTTOM);
  assert.ok(STRIP.y > PANEL_BOTTOM, "the boss bar hangs under the panels");
  assert.ok(HUD_BAND >= PANEL_BOTTOM, "the camera keeps the arena's top wall below the panels");
});

test("one gauge per element carried, most items first, each with its real boss multiplier; kinetic has none", () => {
  const g = elementGauges(owning({ plasma: 3, nanites: 1, cryo: 2, kinetic: 2 }));
  assert.deepEqual(g.map((x) => x.el), ["plasma", "cryo", "nanites"]);
  for (const x of g) assert.equal(x.mult, layerCurve(x.n));
  assert.deepEqual(g.map((x) => x.mult), [1.8, 1.4, 1.0]);
  assert.equal(elementGauges(new Map()).length, 0);
});

test("the left panel is short until you carry an element", () => {
  assert.ok(leftPanelBottom({ owned: new Map() }) < PANEL_BOTTOM);
  assert.equal(leftPanelBottom({ owned: owning({ cryo: 1 }) }), PANEL_BOTTOM);
});

test("the XP tube fills through the current level", () => {
  assert.equal(xpFrac({ level: 1, xp: 0 }), 0);
  const lo = xpForLevel(4), hi = xpForLevel(5);
  assert.ok(Math.abs(xpFrac({ level: 4, xp: (lo + hi) / 2 }) - 0.5) < 1e-9);
  assert.equal(xpFrac({ level: 4, xp: hi + 99 }), 1);
});

test("the six depth fuses: burnt behind you, lit where you are, the last one the boss's", () => {
  const f = depthFuses(3);
  assert.equal(f.length, 6);
  assert.deepEqual(f.map((x) => x.state), ["done", "done", "now", "next", "next", "next"]);
  assert.deepEqual(f.map((x) => x.boss), [false, false, false, false, false, true]);
  assert.ok(depthFuses(8).every((x) => x.state === "done"), "endless: every fuse burnt");
});
