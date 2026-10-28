import { test } from "node:test";
import assert from "node:assert/strict";
import { bossForDay } from "../src/bosses.js";
import { AUGMENT_ELEMENT_MAP } from "../src/elements.js";

const { autopsy, autopsyText, shareText } = await import("../src/ui/result.js");

// 2026-01-01 is rotation day 0 -> sentinel, then hive_mother, prism_core.
test("autopsy reveals the day's strain, its layers and the intended counter", () => {
  assert.equal(bossForDay("2026-01-01"), "sentinel");
  const a = autopsy({ key: "2026-01-01", build: [], tierReached: 3, cleared: false });
  assert.equal(a.strain, "THE SENTINEL");
  assert.deepEqual(a.layers, ["Plating", "Barrier", "Flesh"]);
  assert.deepEqual(a.counter, ["Radiation", "Nanites"]);
  assert.deepEqual(autopsy({ key: "2026-01-02", build: [], cleared: false }).counter, ["Gravity", "Plasma"]);
  assert.deepEqual(autopsy({ key: "2026-01-03", build: [], cleared: false }).counter, ["Nanites", "Radiation"]);
});

test("autopsy names drafted elements, most-drafted first, ignoring kinetic", () => {
  const plasma = ["smoldering-spit", "pilot-light"];
  const nanites = ["daisy-zapper"];
  for (const id of [...plasma, ...nanites]) assert.ok(AUGMENT_ELEMENT_MAP[id], id);
  const kinetic = Object.keys(AUGMENT_ELEMENT_MAP).find((id) => AUGMENT_ELEMENT_MAP[id] === "kinetic");
  const a = autopsy({ key: "2026-01-01", build: [...nanites, ...plasma, kinetic], cleared: false });
  assert.deepEqual(a.drafted, ["Plasma", "Nanites"]);
});

test("autopsyText follows the classified briefing wording", () => {
  const t = autopsyText({ key: "2026-01-01", build: ["smoldering-spit"], tierReached: 3, cleared: false });
  assert.equal(
    t,
    "EXPERIMENT TERMINATED.\nToday's Boss was THE SENTINEL: Plating → Barrier → Flesh.\nIntended Counter: Radiation + Nanites.\nYou drafted pure Plasma."
  );
  assert.ok(autopsyText({ key: "2026-01-01", build: [], cleared: false }).endsWith("You drafted no elements."));
  assert.ok(autopsyText({ key: "2026-01-01", build: ["smoldering-spit", "daisy-zapper"], cleared: false }).endsWith("You drafted Plasma + Nanites."));
});

test("victory share card is DIVE SOLVED and spoiler-free", () => {
  const r = { key: "2026-01-01", build: ["smoldering-spit", "daisy-zapper"], tierReached: 6, cleared: true, clearTime: 164 };
  const t = shareText(r);
  assert.equal(t, "DAILY LAB #2026-01-01 · DIVE SOLVED 2:44\n■■■■■■");
  for (const word of ["Sentinel", "SENTINEL", "Radiation", "Nanites", "Plasma", "Smoldering", "Daisy"]) assert.ok(!t.includes(word), word);
  assert.ok(!/\p{Extended_Pictographic}/u.test(t), "no emoji");
});

test("victory share card adds the endless line when endless was played", () => {
  const t = shareText({ key: "2026-01-01", build: [], tierReached: 14, cleared: true, clearTime: 164, endless: { tier: 14, bosses: 1 } });
  assert.ok(t.endsWith("\nEndless: tier 14, 1 boss beaten"));
});

test("shareText falls back to the key when result.dive is missing", () => {
  assert.ok(shareText({ key: "2026-01-01", build: [], tierReached: 6, cleared: true, clearTime: 1 }).startsWith("DAILY LAB #2026-01-01 "));
});

test("showResult root is opaque and scrollable", async (t) => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  class El { constructor(tag) { this.tagName = tag; this.children = []; this.style = {}; this.className = ""; }
    set textContent(v) { this.children = []; } get textContent() { return ""; }
    appendChild(c) { this.children.push(c); return c; } append(...cs) { cs.forEach((c) => this.appendChild(c)); }
    remove() {} setAttribute() {} addEventListener() {} }
  globalThis.document = { head: new El("head"), getElementById: () => null, createElement: (x) => new El(x), createElementNS: (_n, x) => new El(x) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const { showResult } = await import("../src/ui/result.js");
  const root = new El("main");
  showResult(root, { key: "2026-01-01", build: [], tierReached: 2, cleared: false, path: [] });
  const screen = root.children[0];
  assert.match(screen.style.background, /^#[0-9a-f]{6}$/i);
  assert.equal(screen.style.overflowY, "auto");
});

test("loss share text uses the dive number, falling back to the key", () => {
  const base = { key: "2026-01-01", build: [], tierReached: 3, cleared: false };
  assert.ok(shareText({ ...base, dive: 7 }).startsWith("DAILY LAB #7 · TERMINATED\n"));
  assert.ok(shareText(base).startsWith("DAILY LAB #2026-01-01 · TERMINATED\n"));
});
