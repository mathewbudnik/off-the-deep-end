import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { BOSS_LAYERS, bossForDay } from "../src/bosses.js";
import { STRAIN_NAMES } from "../src/ui/result.js";
import { ELEMENTS, calculateDamage } from "../src/elements.js";
import { ELEMENT_COLOUR } from "../src/render/palette.js";
import { diveNumber, showBriefing, weakElements } from "../src/ui/briefing.js";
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
function setup(t, key = "2026-10-27", opts) {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  const head = new Element("head");
  const document = { head, getElementById: () => null, createElement: (tag) => new Element(tag), createElementNS: (_ns, tag) => new Element(tag) };
  Object.defineProperty(globalThis, "document", { configurable: true, value: document, writable: true });
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const root = new Element("main"), taps = [];
  const view = showBriefing(root, buildDay(key), () => taps.push(1), opts);
  t.after(() => view.destroy());
  return { root, taps, view };
}

test("diveNumber counts days since 2026-10-27, starting at 1", () => {
  assert.equal(diveNumber("2026-10-27"), 1);
  assert.equal(diveNumber("2026-11-03"), 8);
  assert.equal(diveNumber("2027-03-28"), 153);
});

test("briefing shows DIVE #n, subject vs ? specimen, the strain and its layers, WEAK TO, the reel pips, the Gun of the Day, one button", (t) => {
  const { root } = setup(t, "2026-11-03");
  const strain = bossForDay("2026-11-03");
  const names = weakElements(strain).flat().map((e) => e.toUpperCase()).join("");
  const layers = BOSS_LAYERS[strain].map((l) => l.toUpperCase()).join("›");
  assert.equal(root.textContent, `DIVE #8SUBJECTVS?SPECIMEN${STRAIN_NAMES[strain]}${layers}WEAK TO${names}REELSGUN OF THE DAYDART GUNSteady dartsDIVE`);
  assert.equal(root.all((e) => e.tagName === "button").length, 1);
  assert.equal(root.all((e) => e.tagName === "canvas" || e.tagName === "img").length, 0, "no boss picture");
});

test("the first dive's briefing shows the name and the gun; SPECIMEN FILE opens the layers, weaknesses and reels", (t) => {
  const { root, taps } = setup(t, "2026-11-03", { firstDive: true });
  const strain = bossForDay("2026-11-03");
  const names = weakElements(strain).flat().map((e) => e.toUpperCase()).join("");
  const layers = BOSS_LAYERS[strain].map((l) => l.toUpperCase()).join("›");
  assert.equal(root.textContent, `DIVE #8SUBJECTVS?SPECIMEN${STRAIN_NAMES[strain]}SPECIMEN FILEGUN OF THE DAYDART GUNSteady dartsDIVE`);
  const file = root.all((e) => e.tagName === "button" && e.textContent === "SPECIMEN FILE")[0];
  file.dispatchEvent(new Event("click"));
  assert.equal(root.textContent, `DIVE #8SUBJECTVS?SPECIMEN${STRAIN_NAMES[strain]}${layers}WEAK TO${names}REELSGUN OF THE DAYDART GUNSteady dartsDIVE`);
  assert.equal(root.all((e) => e.tagName === "button").length, 1, "only DIVE is left");
  assert.equal(taps.length, 0, "opening the file never starts the dive");
});

test("weakElements follows calculateDamage isStrong per layer, in layer order, de-duplicated", () => {
  for (const strain of Object.keys(BOSS_LAYERS)) {
    const groups = weakElements(strain), flat = groups.flat();
    assert.equal(groups.length, 3);
    assert.equal(new Set(flat).size, flat.length);
    BOSS_LAYERS[strain].forEach((layer, i) => {
      const strong = Object.values(ELEMENTS).filter((e) => calculateDamage(e, layer, 1).isStrong);
      assert.ok(strong.length > 0);
      for (const e of strong) assert.ok(flat.includes(e), `${strain} ${layer} ${e}`);
    });
  }
  assert.deepEqual(weakElements("sentinel").flat(), ["radiation", "nanites", "plasma"]);
});

test("each element is a filled circle in its colour; no emoji glyphs", (t) => {
  const { root } = setup(t, "2026-11-03");
  const marks = root.all((e) => e.getAttribute("data-element"));
  assert.ok(marks.length >= 2);
  for (const m of marks) {
    const circle = m.all((e) => e.tagName === "circle")[0];
    assert.equal(circle.getAttribute("fill"), ELEMENT_COLOUR[m.getAttribute("data-element")]);
  }
  assert.doesNotMatch(root.textContent, /\p{Extended_Pictographic}/u);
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

test("briefing shows today's reel rarity order as five pips, rarity only", (t) => {
  const { root } = setup(t, "2026-11-01");
  const row = root.all((c) => c.className === "dl-brief-reels")[0];
  assert.ok(row, "reel row");
  const pips = row.all((c) => c.className.startsWith("dl-brief-pip"));
  assert.deepEqual(pips.map((p) => p.className.split(" ")[1]), buildDay("2026-11-01").reelTiers);
  for (const p of pips) assert.equal(p.textContent, "", "a pip names no item");
});
