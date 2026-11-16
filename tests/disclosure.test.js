// Viral loop V7: the screen earns its layers. A dive-1 screen shows none of the later labels; a veteran sees all of them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { disclosure, ALL, STAGES, REACTIONS_FROM_DIVE } from "../src/disclosure.js";
import { FINAL_TIER } from "../src/waves.js";
import { reportModel } from "../src/ui/result.js";
import { bossCard, setVariantShown } from "../src/render/draw.js";
import { buildDay } from "../src/daily.js";
import { getAugment } from "../src/augments.js";
import { showBriefing } from "../src/ui/briefing.js";

const dive = (tierReached, cleared = false) => ({ tierReached, cleared });
const VETERAN = [dive(3), dive(FINAL_TIER), dive(FINAL_TIER, true), dive(4)];

test("the stages: first, regular from dive 3, boss on reaching it, cleared after a first clear", () => {
  assert.deepEqual(STAGES, ["first", "regular", "boss", "cleared"]);
  assert.equal(REACTIONS_FROM_DIVE, 3);
  const first = disclosure([]);
  assert.deepEqual(first, { stage: "first", reactions: false, layers: false, featured: false, variant: false, anomaly: false });
  assert.equal(disclosure([dive(2)]).stage, "first", "dive 2 is still the first stage");
  assert.deepEqual(disclosure([dive(2), dive(3)]), { stage: "regular", reactions: true, layers: false, featured: false, variant: false, anomaly: false });
  assert.deepEqual(disclosure([dive(FINAL_TIER)]), { stage: "boss", reactions: true, layers: true, featured: false, variant: false, anomaly: false }, "reaching the boss shows everything before it");
  assert.equal(disclosure([], { deepNow: true }).stage, "boss", "the dive in progress reaching the boss counts");
  assert.equal(disclosure(VETERAN).stage, "cleared");
  assert.deepEqual(ALL, disclosure(VETERAN));
  for (const k of ["reactions", "layers", "featured", "variant", "anomaly"]) assert.equal(ALL[k], true, k);
});

// The same result read by a dive-1 player and by a veteran.
const RESULT = { key: "2026-10-28", dive: 9, cleared: false, tierReached: 3, build: [], reactionIds: ["pinball-blast"],
  anomaly: { cls: 3, name: "Aberrant", oneIn: 240 } };
const sheet = (r) => reportModel(RESULT, { subject: "0427", discoveries: [], metBoss: r.layers, anomaly: r.anomaly, reactions: r.reactions });

test("the autopsy: a dive-1 sheet has no reaction names, layers or anomaly class; a veteran's has all three", () => {
  const fresh = sheet(disclosure([]));
  assert.deepEqual(fresh.reactions, []);
  assert.equal(fresh.layersOnSheet, false);
  assert.equal(fresh.anomaly, null);
  const vet = sheet(disclosure(VETERAN));
  assert.deepEqual(vet.reactions.map((x) => x.name), ["PINBALL BLAST"]);
  assert.equal(vet.layersOnSheet, true);
  assert.deepEqual(vet.anomaly, { name: "ABERRANT", cls: "III", oneIn: 240 });
  assert.deepEqual(sheet(disclosure([dive(2), dive(3)])).reactions.map((x) => x.name), ["PINBALL BLAST"], "names arrive on dive 3");
});

class Element extends EventTarget {
  constructor(tag) { super(); this.tagName = tag; this.children = []; this.style = {}; this.className = ""; this.attrs = new Map(); this.text = ""; }
  set textContent(v) { this.children = []; this.text = String(v); }
  get textContent() { return this.text + this.children.map((c) => c.textContent).join(""); }
  appendChild(c) { c.remove(); this.children.push(c); c.parent = this; return c; }
  append(...cs) { cs.forEach((c) => this.appendChild(c)); }
  replaceChildren(...cs) { this.children = []; this.append(...cs); }
  remove() { if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  all(pred) { return this.children.flatMap((c) => [...(pred(c) ? [c] : []), ...c.all(pred)]); }
}
function briefingText(t, r) {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  const document = { head: new Element("head"), getElementById: () => null, createElement: (tag) => new Element(tag), createElementNS: (_ns, tag) => new Element(tag) };
  Object.defineProperty(globalThis, "document", { configurable: true, value: document, writable: true });
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const root = new Element("main"), day = buildDay("2026-11-03");
  const view = showBriefing(root, day, () => {}, { featured: r.featured });
  t.after(() => view.destroy());
  return { text: root.textContent, names: day.featured.map((id) => getAugment(id).name) };
}

test("the briefing: featured items wait for a first clear", (t) => {
  const fresh = briefingText(t, disclosure([dive(FINAL_TIER)]));
  assert.ok(!fresh.text.includes("FEATURED TODAY"), "no featured block before a clear");
  for (const n of fresh.names) assert.ok(!fresh.text.includes(n), `${n} hidden`);
  const vet = briefingText(t, disclosure(VETERAN));
  assert.ok(vet.text.includes("FEATURED TODAY"));
  for (const n of vet.names) assert.ok(vet.text.includes(n), `${n} shown`);
});

test("the boss card: the variant's name waits for a first clear; the strain and layers always show", (t) => {
  t.after(() => setVariantShown(true));
  const world = { state: "cue", cue: { kind: "entrance", left: 1, total: 2 },
    enemies: [{ type: "boss", dead: false, boss: { strainId: "hive_mother", mutation: { name: "Molten" } } }] };
  setVariantShown(disclosure([dive(FINAL_TIER)]).variant);
  const fresh = bossCard(world);
  assert.equal(fresh.mutation, null);
  assert.ok(fresh.name && fresh.layers.length > 0, "the strain and its layers still show");
  setVariantShown(disclosure(VETERAN).variant);
  assert.equal(bossCard(world).mutation, "Molten");
});

test("main.js reads disclosure for every gated label", () => {
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /const reveal = \(\) => disclosure\(lab\.history\(\)/);
  assert.match(src, /if \(reveal\(\)\.reactions\) showBanner\(w\.events\.firstReaction\)/, "the first-reaction banner waits for dive 3");
  assert.match(src, /featured: reveal\(\)\.featured/);
  assert.match(src, /anomaly: reveal\(\)\.anomaly, reactions: reveal\(\)\.reactions/);
  assert.match(src, /diveAsked\(\(\) => \{ setVariantShown\(reveal\(\)\.variant\);[^}]*game\.dive\(\)/, "the variant flag is read again at every DIVE");
  assert.match(src, /const metBoss = \(\) => reveal\(\)\.layers/);
  assert.doesNotMatch(readFileSync(new URL("../src/world.js", import.meta.url), "utf8"), /disclosure/, "the sim never reads it");
});
