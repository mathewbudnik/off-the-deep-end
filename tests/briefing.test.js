import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { bossForDay } from "../src/bosses.js";
import { STRAIN_NAMES } from "../src/ui/result.js";
import { ELEMENTS, LAYERS } from "../src/elements.js";
import { diveNumber, gunLine, GUN_LINE, showBriefing, gunCard, TILES_NOTE } from "../src/ui/briefing.js";
import { loadAssets } from "../src/render/assets.js";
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
function setup(t, key = "2026-10-27", opts, tweak) {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  const head = new Element("head");
  const document = { head, getElementById: () => null, createElement: (tag) => new Element(tag), createElementNS: (_ns, tag) => new Element(tag) };
  Object.defineProperty(globalThis, "document", { configurable: true, value: document, writable: true });
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const root = new Element("main"), taps = [];
  const day = buildDay(key); tweak?.(day);
  const view = showBriefing(root, day, () => taps.push(1), opts);
  t.after(() => view.destroy());
  return { root, taps, view };
}

test("diveNumber counts days since 2026-10-27, starting at 1", () => {
  assert.equal(diveNumber("2026-10-27"), 1);
  assert.equal(diveNumber("2026-11-03"), 8);
  assert.equal(diveNumber("2027-03-28"), 153);
});

// Hit-word deduction D2: the briefing names the strain and hides its layers; the diver finds them on the way down.
const TILES = `???${TILES_NOTE}`;

test("briefing shows DIVE #n, subject vs ? specimen, the strain, three hidden layer tiles, the reel pips, the Gun of the Day, one button", (t) => {
  const { root } = setup(t, "2026-11-03");
  const strain = bossForDay("2026-11-03");
  assert.equal(root.textContent, `DIVE #8DIVERVS?STRAIN${STRAIN_NAMES[strain]}${TILES}REELSGUN OF THE DAYDART GUNSteady dartsDIVE`);
  assert.equal(root.all((e) => e.tagName === "button").length, 1);
  assert.equal(root.all((e) => e.tagName === "canvas" || e.tagName === "img").length, 0, "no boss picture");
});

test("the briefing never gives the answer: no layer name, no element, no WEAK TO, no emoji", (t) => {
  const { root } = setup(t, "2026-11-03");
  const text = root.textContent;
  for (const word of ["WEAK TO", ...Object.values(LAYERS).map((l) => l.toUpperCase()), ...Object.values(ELEMENTS).filter((e) => e !== "kinetic").map((e) => e.toUpperCase())]) assert.ok(!text.includes(word), word);
  assert.doesNotMatch(text, /\p{Extended_Pictographic}/u);
});

test("the first dive's briefing shows the name and the gun; SPECIMEN FILE opens the hidden tiles and reels", (t) => {
  const { root, taps } = setup(t, "2026-11-03", { firstDive: true });
  const strain = bossForDay("2026-11-03");
  assert.equal(root.textContent, `DIVE #8DIVERVS?STRAIN${STRAIN_NAMES[strain]}SPECIMEN FILEGUN OF THE DAYDART GUNSteady dartsDIVE`);
  const file = root.all((e) => e.tagName === "button" && e.textContent === "SPECIMEN FILE")[0];
  file.dispatchEvent(new Event("click"));
  assert.equal(root.textContent, `DIVE #8DIVERVS?STRAIN${STRAIN_NAMES[strain]}${TILES}REELSGUN OF THE DAYDART GUNSteady dartsDIVE`);
  assert.equal(root.all((e) => e.tagName === "button").length, 1, "only DIVE is left");
  assert.equal(taps.length, 0, "opening the file never starts the dive");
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

// Task 3: the first dive describes the gun in plain words; later dives keep the numeric lines.
test("gunLine on the first dive gives the plain lines (dart keeps its line)", () => {
  assert.equal(gunLine("pistol", { firstDive: true }), "An all-rounder. Steady, reliable shots.");
  assert.equal(gunLine("rifle", { firstDive: true }), "Fast shots. Stronger at long range.");
  assert.equal(gunLine("shotgun", { firstDive: true }), "Six pellets. Strongest up close.");
  assert.equal(gunLine("sniper", { firstDive: true }), "Very slow, but every shot hits extremely hard.");
  assert.equal(gunLine("dart", { firstDive: true }), "Steady darts");
});

test("gunLine after the first dive gives today's GUN_LINE text", () => {
  for (const weapon of ["pistol", "rifle", "shotgun", "sniper", "dart"]) {
    assert.equal(gunLine(weapon, { firstDive: false }), GUN_LINE[weapon], weapon);
  }
});

test("the first dive's Gun of the Day card uses the plain line", (t) => {
  const card = (firstDive) => setup(t, "2026-10-27", { firstDive }, (day) => { day.weapon = "rifle"; }).root.textContent;
  assert.ok(card(true).includes("Fast shots. Stronger at long range."), "plain line on the first dive");
  assert.ok(card(false).includes(GUN_LINE.rifle), "numeric line otherwise");
});

test("gunCard isolates frame 0 of multi-frame weapon sprite sheets to prevent stretching", async (t) => {
  const prevFetch = globalThis.fetch;
  const prevImg = Object.getOwnPropertyDescriptor(globalThis, "Image");
  const prevDoc = Object.getOwnPropertyDescriptor(globalThis, "document");

  const document = { createElement: (tag) => new Element(tag) };
  Object.defineProperty(globalThis, "document", { configurable: true, value: document, writable: true });

  globalThis.fetch = async () => ({
    ok: true,
    json: async () => [
      { file: "hero/hero_weapon_bolt_sniper.png", frameW: 76, frameH: 24, frames: 5 },
      { file: "hero/hero_weapon_dartgun.png", frameW: 32, frameH: 24, frames: 1 }
    ]
  });

  Object.defineProperty(globalThis, "Image", {
    configurable: true,
    value: class {
      constructor() { this.width = 380; this.height = 24; }
      set src(v) {
        this._src = v;
        if (v.includes("dartgun")) { this.width = 32; this.height = 24; }
        if (this.onload) this.onload();
      }
      get src() { return this._src; }
    }
  });

  try {
    await loadAssets("assets/");
    const card = gunCard("sniper");
    const icon = card.children.find((c) => c.className === "dl-brief-gun-icon");
    assert.ok(icon, "should render .dl-brief-gun-icon rather than an unconstrained <img>");
    assert.equal(icon.style.width, "114px", "frame 0 scaled proportionally to 36px height (76 * 1.5)");
    assert.equal(icon.style.backgroundSize, "570px 36px", "entire 5-frame sheet scaled so 1 frame = 114px");

    const dartCard = gunCard("dart");
    const dartIcon = dartCard.children.find((c) => c.className === "dl-brief-gun-icon");
    assert.ok(dartIcon, "renders dart gun icon");
    assert.equal(dartIcon.style.width, "48px", "dart scaled to 48px width");
    assert.equal(dartIcon.style.backgroundSize, "48px 36px", "1-frame sheet scaled to 48px width");
  } finally {
    if (prevFetch) globalThis.fetch = prevFetch; else delete globalThis.fetch;
    if (prevImg) Object.defineProperty(globalThis, "Image", prevImg); else delete globalThis.Image;
    if (prevDoc) Object.defineProperty(globalThis, "document", prevDoc); else delete globalThis.document;
  }
});

