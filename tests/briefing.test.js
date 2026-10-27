import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { BOSS_LAYERS, bossForDay } from "../src/bosses.js";
import { STRAIN_NAMES } from "../src/ui/result.js";
import { diveNumber, showBriefing } from "../src/ui/briefing.js";
import { musicLevel } from "../src/audio.js";

class Element extends EventTarget {
  constructor(tag) { super(); this.tagName = tag; this.children = []; this.style = {}; this.className = ""; this.attrs = new Map(); this.text = ""; }
  set textContent(v) { this.children = []; this.text = String(v); }
  get textContent() { return this.text + this.children.map((c) => c.textContent).join(""); }
  appendChild(c) { c.remove(); this.children.push(c); c.parent = this; return c; }
  append(...cs) { cs.forEach((c) => this.appendChild(c)); }
  remove() { if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  all(pred) { return this.children.flatMap((c) => [...(pred(c) ? [c] : []), ...c.all(pred)]); }
}
function setup(t, key = "2026-10-27") {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  const head = new Element("head");
  const document = { head, getElementById: () => null, createElement: (tag) => new Element(tag), createElementNS: (_ns, tag) => new Element(tag) };
  Object.defineProperty(globalThis, "document", { configurable: true, value: document, writable: true });
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const root = new Element("main"), taps = [];
  const view = showBriefing(root, buildDay(key), () => taps.push(1));
  t.after(() => view.destroy());
  return { root, taps, view };
}

test("diveNumber counts days since 2026-10-27, starting at 1", () => {
  assert.equal(diveNumber("2026-10-27"), 1);
  assert.equal(diveNumber("2026-11-03"), 8);
  assert.equal(diveNumber("2027-03-28"), 153);
});

test("briefing shows DIVE #n, strain name, 3 layer icons in phase order, one button, no other text", (t) => {
  const { root } = setup(t, "2026-11-03");
  const strain = bossForDay("2026-11-03");
  assert.equal(root.textContent, `DIVE #8${STRAIN_NAMES[strain]}DIVE`);
  const icons = root.all((e) => e.getAttribute("data-layer"));
  assert.deepEqual(icons.map((e) => e.getAttribute("data-layer")), [...BOSS_LAYERS[strain]]);
  assert.equal(root.all((e) => e.tagName === "button").length, 1);
});

test("tapping DIVE calls onDive once", (t) => {
  const { root, taps } = setup(t);
  const btn = root.all((e) => e.tagName === "button")[0];
  btn.dispatchEvent(new Event("click"));
  btn.dispatchEvent(new Event("click"));
  assert.equal(taps.length, 1);
});

test("briefing music plays at menu level", () => {
  assert.equal(musicLevel("briefing"), musicLevel("lab"));
});
