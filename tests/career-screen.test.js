import { test } from "node:test";
import assert from "node:assert/strict";
import { createStorage } from "../src/storage.js";
import { FEATS } from "../src/feats.js";
import { SUITS } from "../src/suits.js";

const { careerModel } = await import("../src/ui/career.js");
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const day = (n) => new Date(Date.UTC(2026, 8, n)).toISOString().slice(0, 10);
const clear = (n, o = {}) => ({ key: day(n), tierReached: 6, cleared: true, clearTime: 210, layersBroken: 3, build: ["rage-juice", "daisy-zapper", "pocket-boom", "toxic-drool", "lucky-tooth", "needle-nose"], reactionIds: [], stats: { kills: 100, dashes: 4, heartsLost: 2 }, ...o });
// 9 clears in a row: level 10 (FIELD DIVER), ON FILE and REGULAR earned, HAZARD and NAVY issued.
function veteran() {
  const s = createStorage(memory());
  for (let n = 1; n <= 9; n++) s.awardDive(clear(n, n === 9 ? { tierReached: 9, endless: { tier: 9 } } : {}));
  return s;
}

test("storage: only an earned title can be worn; the default follows the rank", () => {
  const s = veteran(), c = s.getCareer();
  assert.ok(c.level >= 10 && c.level < 20, `level ${c.level}`);
  assert.deepEqual(c.titles, ["INTERN", "LAB TECH", "FIELD DIVER", "ON FILE", "REGULAR"]);
  assert.equal(c.title, "FIELD DIVER");
  assert.equal(s.setTitle("CHIEF OF THE DEEP"), false);
  assert.equal(s.setTitle("STEADY HANDS"), false);
  assert.equal(s.setTitle("REGULAR"), true);
  assert.equal(s.getCareer().title, "REGULAR");
  assert.equal(createStorage(memory()).getCareer().title, "INTERN");
});

test("careerModel: level, bar, the next rank, titles, suits and the service record", () => {
  const s = veteran();
  s.setSuit("tagged");
  const c = s.getCareer(), m = careerModel(c, s.history(), "4821");
  assert.equal(m.header, "SUBJECT 4821");
  assert.equal(m.level, c.level);
  assert.equal(m.bar.text, `${c.into} / ${c.need}`);
  assert.equal(m.nextRank, "NEXT RANK · SENIOR DIVER AT CLEARANCE 20");
  assert.deepEqual(m.titles.filter((t) => t.worn).map((t) => t.text), ["FIELD DIVER"]);
  assert.deepEqual(m.suits.filter((x) => x.unlocked).map((x) => x.id), ["mint", "burn-team", "tagged"]);
  assert.deepEqual(m.suits.filter((x) => x.worn).map((x) => x.name), ["TAGGED"]);
  assert.equal(m.suits.find((x) => x.worn).line, SUITS.find((x) => x.id === "tagged").line, "Dr. V's line for the worn suit");
  assert.equal(m.featCount, "2 of 19");
  assert.deepEqual(Object.fromEntries(m.stats), { "Dives on file": "9", "Specimens down": "9", "Deepest floor": "9", "Confirmed kills": "900", "Longest streak": "9 days", "Most issued": "DAISY ZAPPER · 9" });
});

test("careerModel leaks nothing: unearned feats and feat-issued suits are '?', level suits show only their level", () => {
  const s = veteran(), m = careerModel(s.getCareer(), s.history(), "4821");
  const text = JSON.stringify(m);
  for (const f of FEATS) if (!["first-file", "regular"].includes(f.id)) { assert.ok(!text.includes(`"${f.title}"`), f.title); assert.ok(!text.includes(f.id), f.id); }
  m.suits.forEach((x, i) => {
    if (x.unlocked) return;
    const suit = SUITS[i];
    assert.equal(x.colour, null);
    if (suit.feat) assert.deepEqual([x.id, x.name, x.lock], [null, "?", "?"]); else assert.deepEqual([x.id, x.name, x.lock], [suit.id, suit.name, `C${suit.level}`]);
  });
  assert.equal(m.suits.filter((x) => x.lock === "?").length, 7);
});

test("careerModel: a new subject and the cap", () => {
  const fresh = careerModel(createStorage(memory()).getCareer(), [], "0001");
  assert.deepEqual([fresh.level, fresh.title, fresh.featCount, fresh.bar.text], [1, "INTERN", "0 of 19", "0 / 100"]);
  assert.deepEqual(Object.fromEntries(fresh.stats)["Deepest floor"], "--");
  const top = careerModel({ total: 40000, level: 50, into: 5700, need: null, title: "CHIEF OF THE DEEP", titles: ["CHIEF OF THE DEEP"], feats: {}, suit: "mint", suits: ["mint"] }, [], "0001");
  assert.deepEqual([top.bar.pct, top.nextRank], [1, null]);
});

test("the screen: tapping a title or an issued suit calls its handler; locked suits are disabled", async (t) => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  class El { constructor(tag) { this.tagName = tag; this.children = []; this.style = {}; this.className = ""; this.listeners = {}; this.text = ""; this.attrs = {}; }
    set textContent(v) { this.text = String(v); } get textContent() { return this.text + this.children.map((c) => c.textContent).join(" "); }
    appendChild(c) { this.children.push(c); return c; } append(...cs) { cs.forEach((c) => this.appendChild(c)); }
    remove() {} setAttribute(k, v) { this.attrs[k] = v; } addEventListener(type, fn) { this.listeners[type] = fn; } }
  globalThis.document = { head: new El("head"), getElementById: () => null, createElement: (x) => new El(x), createElementNS: (_n, x) => new El(x) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const { showCareer } = await import("../src/ui/career.js");
  const all = (e) => [e, ...e.children.flatMap(all)];
  const s = veteran(), root = new El("main"), calls = [];
  showCareer(root, careerModel(s.getCareer(), s.history(), "4821"), { onTitle: (x) => calls.push(["title", x]), onSuit: (x) => calls.push(["suit", x]), onBack: () => calls.push(["back"]) });
  const chips = all(root).filter((e) => e.className.startsWith("cr-chip")), suits = all(root).filter((e) => e.className.startsWith("cr-suit") && e.tagName === "button");
  assert.equal(chips.length, 5);
  chips.find((c) => c.text === "REGULAR").listeners.click();
  assert.equal(chips.find((c) => c.className === "cr-chip on").listeners.click, undefined, "the worn title is not a button to press");
  assert.equal(suits.length, 16);
  suits[1].listeners.click();
  assert.equal(suits.filter((b) => b.disabled).length, 13);
  assert.equal(suits.filter((b) => b.className.includes("big")).length, 9, "standard issue and the wardrobe are the big tiles");
  all(root).find((e) => e.className === "cr-back").listeners.click();
  assert.deepEqual(calls, [["title", "REGULAR"], ["suit", "burn-team"], ["back"]]);
  const text = root.textContent;
  for (const f of FEATS) if (!["first-file", "regular"].includes(f.id)) assert.ok(!text.includes(f.title), f.title);
  assert.ok(text.includes("FEATS ON RECORD (2 of 19)"));
});

test("adoptCareer: a second device takes the server's larger total and feats; a smaller one changes nothing; junk is ignored", () => {
  const fresh = createStorage(memory());
  assert.equal(fresh.adoptCareer(null), false);
  assert.equal(fresh.adoptCareer({ clearance: "lots" }), false);
  assert.equal(fresh.adoptCareer({ clearance: 1800, feats: { "first-file": "2026-09-01", "not-a-feat": "2026-09-01" }, title: "ON FILE", suit: "tagged", chosen: { title: "ON FILE", suit: "tagged" } }), true);
  const c = fresh.getCareer();
  assert.deepEqual([c.total, c.level, c.title, c.suit], [1800, 10, "ON FILE", "tagged"]);
  assert.deepEqual(c.feats, { "first-file": "2026-09-01" });
  const s = veteran(), before = s.getCareer();
  s.setSuit("burn-team");
  assert.equal(s.adoptCareer({ clearance: 5, feats: { regular: "2026-08-01" }, title: "INTERN", suit: "mint", chosen: { title: null, suit: null } }), true);
  const after = s.getCareer();
  assert.equal(after.total, before.total, "the larger total stays");
  assert.equal(after.feats.regular, "2026-08-01", "the earlier day is kept");
  assert.deepEqual([after.title, after.suit], [before.title, "burn-team"], "what this device already wears stays");
});
