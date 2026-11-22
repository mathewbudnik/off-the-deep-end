import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay, dayName } from "../src/daily.js";
import { getAugment } from "../src/augments.js";
import { bossForDay } from "../src/bosses.js";
import { STRAIN_NAMES } from "../src/ui/result.js";
import { ELEMENTS, LAYERS } from "../src/elements.js";
import { diveNumber, gunLine, GUN_LINE, showBriefing, gunCard, TILES_NOTE, ruleModel } from "../src/ui/briefing.js";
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
const HEAD = "STATION 4 · SPECIMEN DOSSIERDIVE #8"; // polish P8: the briefing is a dossier on the desk
// S7: the day's featured items sit in the file, after the reel pips: the day's name, then each item's name.
// Daily rule R2: today's rule sits under the strain, outside the specimen file (it changes the run, so it shows on a first dive too).
const RULE = (() => { const m = ruleModel(buildDay("2026-11-03")); return m ? `TODAY'S RULE${m.name}${m.line}` : ""; })();
const FEAT = (() => { const day = buildDay("2026-11-03"); return `FEATURED TODAY${dayName(day).toUpperCase()}${day.featured.map((id) => (/^[A-Z]{2}$/.test(getAugment(id).icon) ? getAugment(id).icon : "") + getAugment(id).name).join("")}`; })(); // no icon sheets in Node: a code-icon card shows its placeholder tile

test("briefing shows DIVE #n, diver vs ? strain, the strain, three hidden layer tiles, the reel pips, the Gun of the Day, one button", (t) => {
  const { root } = setup(t, "2026-11-03");
  const strain = bossForDay("2026-11-03");
  assert.equal(root.textContent, `${HEAD}DIVERVS?STRAINCLASSIFIED${STRAIN_NAMES[strain]}${RULE}${TILES}REELS${FEAT}GUN OF THE DAYPLASMA PISTOLFires in quick bursts, then has a reloadDIVE`);
  assert.equal(root.all((e) => e.tagName === "button").length, 1);
  assert.equal(root.all((e) => (e.tagName === "canvas" || e.tagName === "img") && !String(e.className).includes("bf-rule-icon")).length, 0, "no boss picture (the rule's icon is not one)");
});

test("the briefing never gives the answer: no layer name, no element, no WEAK TO, no emoji", (t) => {
  const { root } = setup(t, "2026-11-03");
  const text = root.textContent.replace(/PLASMA PISTOL|plasma bolts/gi, ""); // the gun's own name is not a hint
  for (const word of ["WEAK TO", ...Object.values(LAYERS).map((l) => l.toUpperCase()), ...Object.values(ELEMENTS).filter((e) => e !== "kinetic").map((e) => e.toUpperCase())]) assert.ok(!text.includes(word), word);
  assert.doesNotMatch(text, /\p{Extended_Pictographic}/u);
});

test("the first dive's briefing shows the name and the gun; SPECIMEN FILE opens the hidden tiles, reels and featured items", (t) => {
  const { root, taps } = setup(t, "2026-11-03", { firstDive: true });
  const strain = bossForDay("2026-11-03");
  assert.equal(root.textContent, `${HEAD}DIVERVS?STRAINCLASSIFIED${STRAIN_NAMES[strain]}${RULE}SPECIMEN FILEGUN OF THE DAYPLASMA PISTOLFires in quick bursts, then has a reload.DIVE`);
  const file = root.all((e) => e.tagName === "button" && e.textContent === "SPECIMEN FILE")[0];
  file.dispatchEvent(new Event("click"));
  assert.equal(root.textContent, `${HEAD}DIVERVS?STRAINCLASSIFIED${STRAIN_NAMES[strain]}${RULE}${TILES}REELS${FEAT}GUN OF THE DAYPLASMA PISTOLFires in quick bursts, then has a reload.DIVE`);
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
test("gunLine on the first dive gives the plain lines", () => {
  assert.equal(gunLine("pistol", { firstDive: true }), "Fires in quick bursts, then has a reload.");
  assert.equal(gunLine("rifle", { firstDive: true }), "Fast shots. Stronger at long range.");
  assert.equal(gunLine("shotgun", { firstDive: true }), "Six pellets. Strongest up close.");
  assert.equal(gunLine("sniper", { firstDive: true }), "Very slow, but every shot hits extremely hard.");
});

test("gunLine after the first dive gives today's GUN_LINE text", () => {
  for (const weapon of ["pistol", "rifle", "shotgun", "sniper"]) {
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
      { file: "hero/hero_weapon_plasma_pistol.png", frameW: 32, frameH: 24, frames: 1 }
    ]
  });

  Object.defineProperty(globalThis, "Image", {
    configurable: true,
    value: class {
      constructor() { this.width = 380; this.height = 24; }
      set src(v) {
        this._src = v;
        if (v.includes("plasma_pistol")) { this.width = 32; this.height = 24; }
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

    const pistolCard = gunCard("pistol");
    const pistolIcon = pistolCard.children.find((c) => c.className === "dl-brief-gun-icon");
    assert.ok(pistolIcon, "renders the plasma pistol icon");
    assert.equal(pistolIcon.style.width, "48px", "pistol scaled to 48px width");
    assert.equal(pistolIcon.style.backgroundSize, "48px 36px", "1-frame sheet scaled to 48px width");
  } finally {
    if (prevFetch) globalThis.fetch = prevFetch; else delete globalThis.fetch;
    if (prevImg) Object.defineProperty(globalThis, "Image", prevImg); else delete globalThis.Image;
    if (prevDoc) Object.defineProperty(globalThis, "document", prevDoc); else delete globalThis.document;
  }
});


// Polish P8: the dossier fills its lower half with today's top three and the streak, and stays readable.
test("the dossier shows the streak and today's top three when the board answers, and nothing when it does not", async (t) => {
  const rows = [{ position: 1, username: "Ace", tier: 9 }, { position: 2, username: "mara", tier: 6 }, { position: 3, username: "kit", tier: 5 }, { position: 4, username: "x", tier: 4 }];
  let opened = 0;
  const { root } = setup(t, "2026-11-03", { streakDays: 4, boardTop: Promise.resolve(rows), onOpen: () => opened++ });
  await new Promise((r) => setImmediate(r));
  const text = root.textContent;
  assert.match(text, /this dive makes 4 days in a row/);
  assert.match(text, /TODAY'S BOARD SO FAR#1 Ace6\/6 \+3#2 mara6\/6#3 kit5\/6/);
  assert.doesNotMatch(text, /#4/, "three rows");
  assert.equal(opened, 1, "the sting plays on open");
  const quiet = setup(t, "2026-11-03", { streakDays: 1, boardTop: Promise.resolve(null) });
  await new Promise((r) => setImmediate(r));
  assert.match(quiet.root.textContent, /this dive starts a streak/);
  assert.doesNotMatch(quiet.root.textContent, /TODAY'S BOARD/);
  assert.ok(quiet.root.all((e) => e.className === "bf-board").every((b) => b.style.display === "none"), "an empty board leaves no box");
});

test("the dossier's type is never under 11 px, and its layer slots stay '?'", async (t) => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/ui/briefing.js", import.meta.url), "utf8");
  const css = src.slice(src.indexOf("const CSS"), src.indexOf("`;", src.indexOf("const CSS")));
  for (const m of css.matchAll(/font-size:(\d+(?:\.\d+)?)px/g)) assert.ok(Number(m[1]) >= 11, `font-size ${m[1]}px`);
  const { root } = setup(t, "2026-11-03");
  const slots = root.all((e) => e.tagName === "i" && e.className === "");
  assert.deepEqual(slots.map((s) => s.textContent), ["?", "?", "?"]);
});

test("a guest's briefing offers Claim a name before DIVE; a claim removes it; no onClaim, no button", (t) => {
  const claims = [];
  const { root, taps } = setup(t, "2026-10-27", { onClaim: (done) => claims.push(done) });
  const btn = () => root.all((e) => e.tagName === "button" && e.textContent === "Claim a name")[0];
  assert.ok(btn(), "the guest sees the claim");
  btn().dispatchEvent(new Event("click"));
  assert.equal(claims.length, 1);
  assert.equal(taps.length, 0, "claiming never starts the dive");
  claims[0]();
  assert.equal(btn(), undefined, "claimed: the button goes");
  const plain = setup(t).root;
  assert.equal(plain.all((e) => e.tagName === "button" && e.textContent === "Claim a name").length, 0);
});
