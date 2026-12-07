import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { countUp, countValue, installPress, shutter, shuttered, SHUTTER_MS } from "../src/ui/fx.js";
import { RECIPES } from "../src/sound/recipes.js";

test("the shutter runs only between lab screens", () => {
  assert.equal(shuttered("home", "stats"), true);
  assert.equal(shuttered("report", "home"), true);
  assert.equal(shuttered("home", "briefing"), true);
  assert.equal(shuttered(null, "home"), false, "the first screen comes up under the loader");
  assert.equal(shuttered("home", "home"), false);
  for (const [a, b] of [["briefing", "lab"], ["lab", "fight"], ["fight", "reel"], ["dying", "result"], ["fight", "pick"]]) assert.equal(shuttered(a, b), false, `${a}->${b}`);
});

test("reduced motion skips the shutter; otherwise it clunks once and removes itself", async (t) => {
  assert.equal(shutter({}, { reduced: true }).el, null);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  let removed = 0;
  globalThis.document = { head: { appendChild() {} }, createElement: () => ({ style: {}, setAttribute() {}, remove() { removed++; } }) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const kids = [];
  let clunks = 0;
  const s = shutter({ appendChild: (e) => kids.push(e) }, { onClunk: () => clunks++ });
  assert.equal(kids.length, 1);
  assert.equal(clunks, 1);
  t.mock.timers.tick(SHUTTER_MS + 20);
  await s.done;
  assert.equal(removed, 1);
});

test("a count lands exactly on its value and only ever moves toward it", () => {
  assert.equal(countValue(0, 87, 1), 87);
  assert.equal(countValue(0, 87, 0), 0);
  let prev = 0;
  for (let t = 0; t <= 1.0001; t += 0.05) { const v = countValue(0, 87, t); assert.ok(v >= prev - 1e-9 && v <= 87); prev = v; }
  assert.equal(countValue(120, 40, 2), 40);
});

test("countUp with reduced motion writes the final value at once", async () => {
  const el = { textContent: "" };
  await countUp(el, 0, 204, { reduced: true, format: (v) => `+${Math.round(v)}` });
  assert.equal(el.textContent, "+204");
});

test("installPress presses any button under the root and calls onPress", () => {
  const listeners = {};
  const root = { addEventListener: (t, f) => { listeners[t] = f; }, removeEventListener: (t) => { delete listeners[t]; } };
  const pressed = [];
  const cls = new Set();
  const btn = { disabled: false, classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c) } };
  const off = installPress(root, { onPress: (b) => pressed.push(b) });
  listeners.pointerdown({ target: { closest: () => btn } });
  assert.deepEqual(pressed, [btn]);
  assert.ok(cls.has("fx-down"));
  listeners.pointerup();
  assert.ok(!cls.has("fx-down"));
  listeners.pointerdown({ target: { closest: () => ({ ...btn, disabled: true }) } });
  listeners.pointerdown({ target: { closest: () => null } });
  assert.equal(pressed.length, 1, "disabled buttons and empty space make no sound");
  off();
  assert.equal(Object.keys(listeners).length, 0);
});

test("every UI sound is a short phrase on the effects bus", () => {
  for (const name of ["press", "open", "close", "page", "tick", "clunk", "stamp"]) {
    const phrase = RECIPES[`ui.${name}`]({}, Math.random);
    assert.ok(phrase.length >= 1, name);
    for (const v of phrase) assert.ok(v.dur <= 0.15 && v.peak <= 0.15 && v.bus === "suit", name);
  }
});

test("main.js runs every lab button through the press kit and every lab screen change through the shutter", () => {
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /installPress\(document\.body/);
  assert.match(src, /shuttered\(prevShown, want\)/);
  // Every lab screen builds its buttons under #ui or document.body, which installPress covers; no screen stops pointerdown from reaching it.
  for (const f of readdirSync(new URL("../src/ui/", import.meta.url))) {
    const s = readFileSync(new URL(`../src/ui/${f}`, import.meta.url), "utf8");
    assert.ok(!/pointerdown[^\n]*stopPropagation\(\)/.test(s), `${f} swallows pointerdown`);
  }
});
