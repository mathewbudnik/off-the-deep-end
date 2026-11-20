// The corner-panel HUD (visual overhaul V4): what each panel shows comes from real game data.
import test from "node:test";
import assert from "node:assert/strict";
import { PANEL_L, PANEL_R, PANEL_R_BOTTOM, PANEL_BOTTOM, HEART_WELL, PAUSE_KEY, PAUSE_HIT, elementGauges, GAUGE_ORDER, xpFrac, xpFlow, XP_FLOW, depthFuses, leftPanelWidth, heartWellWidth } from "../src/render/hud-panels.js";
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

test("the panels sit in the top corners, the same margin from each edge, with everything else under them", () => {
  assert.equal(360 - (PANEL_R.x + PANEL_R.w), PANEL_L.x, "the same margin from each edge");
  assert.ok(PANEL_R_BOTTOM <= PANEL_BOTTOM);
  assert.ok(HEART_WELL.y >= PANEL_L.y && HEART_WELL.y + HEART_WELL.h < PANEL_BOTTOM);
  assert.equal(HUD_ROW_H, PANEL_BOTTOM);
  assert.ok(STRIP.y > PANEL_BOTTOM, "the boss bar hangs under the panels");
  assert.ok(HUD_BAND >= PANEL_BOTTOM, "the camera keeps the arena's top wall below the panels");
});

test("every element has a fixed gauge slot: dark until carried, then lit with its real boss multiplier; kinetic has none", () => {
  const g = elementGauges(owning({ plasma: 3, nanites: 1, cryo: 2, kinetic: 2 }));
  assert.deepEqual(g.map((x) => x.el), GAUGE_ORDER, "the same slots whatever you carry");
  assert.ok(!g.some((x) => x.el === "kinetic"));
  for (const x of g) assert.equal(x.mult, x.n ? layerCurve(x.n) : null);
  assert.deepEqual(g.map((x) => x.mult), [1.8, null, 1.0, null, 1.4]);
  assert.ok(elementGauges(new Map()).every((x) => x.n === 0 && x.mult === null), "a fresh run: all five dark");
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

test("the pause key sits in the right panel's top-right corner, and its tap area is thumb-sized", () => {
  assert.ok(PAUSE_KEY.x >= PANEL_R.x + PANEL_R.w / 2 && PAUSE_KEY.x + PAUSE_KEY.w <= PANEL_R.x + PANEL_R.w - 2, "inside the panel, on its right");
  assert.ok(PAUSE_KEY.y >= PANEL_R.y && PAUSE_KEY.y + PAUSE_KEY.h <= 38, "on the top row, above the fuses");
  assert.ok(PAUSE_HIT.x <= PAUSE_KEY.x && PAUSE_HIT.y <= PAUSE_KEY.y && PAUSE_HIT.x + PAUSE_HIT.w >= PAUSE_KEY.x + PAUSE_KEY.w && PAUSE_HIT.y + PAUSE_HIT.h >= PAUSE_KEY.y + PAUSE_KEY.h, "covers the key");
  assert.ok(PAUSE_HIT.w >= 40 && PAUSE_HIT.h >= 36, "a thumb-sized target");
  assert.ok(PAUSE_HIT.y + PAUSE_HIT.h < 52, "stops above the score");
});

test("the XP liquid eases up to the real level and sloshes on a gain, then settles; a level-up refills from empty", () => {
  const st = xpFlow({}, 0, 1, 0);
  xpFlow(st, 0.5, 1, 0.1);
  assert.ok(st.shown > 0 && st.shown < 0.5, "it rises, it doesn't jump");
  assert.ok(st.slosh >= XP_FLOW.kickMin * 0.5, "the gain kicks a slosh");
  for (let i = 0; i < 100; i++) xpFlow(st, 0.5, 1, 0.05);
  assert.ok(Math.abs(st.shown - 0.5) < 1e-3 && st.slosh < 0.01, "settles at the real level");
  xpFlow(st, 0.1, 2, 0.05);
  assert.ok(st.shown < 0.1, "a new level starts the tube from empty");
});

test("the hearts well grows with the hearts row and never leaves the panel (no 5/5 count)", () => {
  const w = PANEL_L.w;
  assert.ok(heartWellWidth(60, w) < heartWellWidth(85, w), "more hearts, a longer well");
  assert.ok(heartWellWidth(85, w) < w - 8, "five hearts leave no empty bar after them");
  assert.equal(heartWellWidth(400, w), w - 8);
});
