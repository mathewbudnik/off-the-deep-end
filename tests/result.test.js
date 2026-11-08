import { test } from "node:test";
import assert from "node:assert/strict";
import { bossForDay } from "../src/bosses.js";
import { AUGMENT_ELEMENT_MAP } from "../src/elements.js";

const { autopsy, autopsyText, shareText, reportModel, nextLine } = await import("../src/ui/result.js");

// 2026-01-05 is a Monday -> sentinel, then hive_mother (Tuesday) and prism_core (Wednesday).
test("autopsy reveals the day's strain, its layers and the intended counter", () => {
  assert.equal(bossForDay("2026-01-05"), "sentinel");
  const a = autopsy({ key: "2026-01-05", build: [], tierReached: 3, cleared: false });
  assert.equal(a.strain, "THE SENTINEL");
  assert.deepEqual(a.layers, ["Plating", "Barrier", "Flesh"]);
  assert.deepEqual(a.counter, ["Radiation", "Nanites"]);
  assert.deepEqual(autopsy({ key: "2026-01-06", build: [], cleared: false }).counter, ["Gravity", "Plasma"]);
  assert.deepEqual(autopsy({ key: "2026-01-07", build: [], cleared: false }).counter, ["Nanites", "Radiation"]);
});

test("autopsy names drafted elements, most-drafted first, ignoring kinetic", () => {
  const plasma = ["smoldering-spit", "pilot-light"];
  const nanites = ["daisy-zapper"];
  for (const id of [...plasma, ...nanites]) assert.ok(AUGMENT_ELEMENT_MAP[id], id);
  const kinetic = Object.keys(AUGMENT_ELEMENT_MAP).find((id) => AUGMENT_ELEMENT_MAP[id] === "kinetic");
  const a = autopsy({ key: "2026-01-05", build: [...nanites, ...plasma, kinetic], cleared: false });
  assert.deepEqual(a.drafted, ["Plasma", "Nanites"]);
});

test("autopsyText follows the classified briefing wording", () => {
  const t = autopsyText({ key: "2026-01-05", build: ["smoldering-spit"], tierReached: 3, cleared: false });
  assert.equal(
    t,
    "EXPERIMENT TERMINATED.\nToday's Boss was THE SENTINEL: Plating → Barrier → Flesh.\nIntended Counter: Radiation + Nanites.\nYou drafted pure Plasma."
  );
  assert.ok(autopsyText({ key: "2026-01-05", build: [], cleared: false }).endsWith("You drafted no elements."));
  assert.ok(autopsyText({ key: "2026-01-05", build: ["smoldering-spit", "daisy-zapper"], cleared: false }).endsWith("You drafted Plasma + Nanites."));
});

test("victory share card leads with Lab depth 6/6 and is spoiler-free", () => {
  const r = { key: "2026-01-01", build: ["smoldering-spit", "daisy-zapper"], tierReached: 6, cleared: true, clearTime: 164 };
  const t = shareText(r);
  assert.equal(t, "DAILY LAB #2026-01-01 · LAB DEPTH 6/6\n■■■■■■  solved in 2:44");
  for (const word of ["Sentinel", "SENTINEL", "Radiation", "Nanites", "Plasma", "Smoldering", "Daisy"]) assert.ok(!t.includes(word), word);
  assert.ok(!/\p{Extended_Pictographic}/u.test(t), "no emoji");
});

test("victory share card adds the endless line when endless was played", () => {
  const t = shareText({ key: "2026-01-01", build: [], tierReached: 14, cleared: true, clearTime: 164, endless: { tier: 14, bosses: 1 } });
  assert.ok(t.startsWith("DAILY LAB #2026-01-01 · LAB DEPTH 6/6 +8\n"), "endless counts on past 6/6");
  assert.ok(t.endsWith("\nEndless: 1 boss beaten"));
});

test("shareText falls back to the key when result.dive is missing", () => {
  assert.ok(shareText({ key: "2026-01-01", build: [], tierReached: 6, cleared: true, clearTime: 1 }).startsWith("DAILY LAB #2026-01-01 "));
});

test("showResult builds an opaque lab scene with a scrollable sheet", async (t) => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  class El { constructor(tag) { this.tagName = tag; this.children = []; this.style = {}; this.className = ""; }
    set textContent(v) { this.children = []; } get textContent() { return ""; }
    appendChild(c) { this.children.push(c); return c; } append(...cs) { cs.forEach((c) => this.appendChild(typeof c === "string" ? new El("#text") : c)); }
    remove() {} setAttribute() {} addEventListener() {} }
  globalThis.document = { head: new El("head"), getElementById: () => null, createElement: (x) => new El(x), createElementNS: (_n, x) => new El(x) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const { showResult } = await import("../src/ui/result.js");
  const root = new El("main");
  showResult(root, { key: "2026-01-01", build: [], tierReached: 2, cleared: false, path: [] });
  const scene = root.children[0];
  assert.equal(scene.className, "lab-scene"); // the scene wall is opaque (lab-type.css.js)
  const find = (el, cls) => el.className === cls ? el : el.children.map((c) => find(c, cls)).find(Boolean);
  assert.equal(find(scene, "rp-sheet").style.overflowY, "auto");
});

// Boss-to-ending design §4: the file shows one thing at a time; a tap skips to the whole sheet.
async function resultDom(t) {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  class El { constructor(tag) { this.tagName = tag; this.children = []; this.style = {}; this.className = ""; this.listeners = {}; this.text = ""; }
    set textContent(v) { this.text = String(v); } get textContent() { return this.text + this.children.map((c) => c.textContent).join(" "); }
    appendChild(c) { this.children.push(c); return c; } append(...cs) { cs.forEach((c) => this.appendChild(typeof c === "string" ? Object.assign(new El("#text"), { text: c }) : c)); }
    remove() {} setAttribute() {} addEventListener(type, fn) { this.listeners[type] = fn; } }
  globalThis.document = { head: new El("head"), getElementById: () => null, createElement: (x) => new El(x), createElementNS: (_n, x) => new El(x) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const mod = await import("../src/ui/result.js");
  const all = (el) => [el, ...el.children.flatMap((c) => all(c))];
  return { ...mod, El, all };
}
const lossResult = { key: "2026-01-01", dive: 3, build: ["daisy-zapper"], tierReached: 6, cleared: false, layersBroken: 1, path: [], stats: { kills: 140, time: 200, weapon: "dart" },
  anomaly: { cls: 3, name: "Aberrant", oneIn: 240 } };

test("the file reveals one step at a time: verdict, each layer, the lesson, the build, the close", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { showResult, REVEAL_SECONDS, El, all } = await resultDom(t);
  const root = new El("main");
  const view = showResult(root, lossResult, { streakDays: 2 });
  const steps = all(root).filter((e) => e.className === "rp-step");
  assert.deepEqual(steps.map((s) => s.step), ["verdict", "layer", "layer", "layer", "lesson", "build", "close"]);
  const shown = () => steps.filter((s) => s.style.display !== "none").length;
  assert.equal(shown(), 1, "only the verdict at first");
  assert.match(steps[0].textContent, /Lab depth/);
  assert.doesNotMatch(steps[0].textContent, /Confirmed kills|Time in water/);
  t.mock.timers.tick(REVEAL_SECONDS * 1000);
  assert.equal(shown(), 2);
  for (let i = 0; i < 10; i++) t.mock.timers.tick(REVEAL_SECONDS * 1000);
  assert.equal(shown(), steps.length);
  view.destroy();
});

test("a tap on the sheet shows the whole file at once", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  const view = showResult(root, lossResult);
  all(root).find((e) => e.className === "rp-sheet").listeners.click();
  assert.ok(all(root).filter((e) => e.className === "rp-step").every((s) => s.style.display !== "none"));
  view.destroy();
});

test("a returning view (reveal: false) shows everything at once", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  showResult(root, lossResult, { reveal: false }).destroy();
  assert.ok(all(root).filter((e) => e.className === "rp-step").every((s) => s.style.display !== "none"));
});

test("kills, time, weapon and the anomaly fold into the full file; nothing is lost", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  showResult(root, lossResult, { reveal: false }).destroy();
  const file = all(root).find((e) => e.tagName === "details");
  assert.ok(file, "a folded full file");
  for (const s of ["Time in water", "Confirmed kills", "Issued weapon", "ABERRANT"]) assert.match(file.textContent, new RegExp(s));
  assert.doesNotMatch(file.textContent, /Lab depth/, "the verdict stays on top");
});

test("loss share text uses the dive number, falling back to the key", () => {
  const base = { key: "2026-01-01", build: [], tierReached: 3, cleared: false };
  assert.ok(shareText({ ...base, dive: 7 }).startsWith("DAILY LAB #7 · LAB DEPTH 3/6\n"));
  assert.ok(shareText(base).startsWith("DAILY LAB #2026-01-01 · LAB DEPTH 3/6\n"));
});

test("report for an old saved result without new fields (Review Focus 2)", () => {
  const m = reportModel({ key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: [] }, { subject: "0427", discoveries: [] });
  assert.equal(m.stamp, "TERMINATED");
  assert.equal(m.anomaly, null);
  assert.deepEqual(m.layers.map((l) => l.state), ["not reached", "not reached", "not reached"], "tier 4 never met the specimen");
  assert.deepEqual(m.header, { dive: 8, label: "Dive 008", date: "28 Oct", subject: "0427" });
  assert.deepEqual(m.fields[0], ["Lab depth", "4/6"]);
  assert.equal(m.margin, "", "layers are not on a newcomer's sheet: no layer lesson there");
  assert.match(m.fileLesson, /^the [a-z]+ falls to [a-z]+$/);
  assert.deepEqual(m.reactions, []);
});

test("the autopsy never blames a layer the subject never met, nor asks for an element it already had", () => {
  // 2026-11-04 (a Wednesday) Prism Core: Barrier > Plating > Flesh; Daisy Zapper is nanites, strong against Barrier.
  const base = { key: "2026-11-04", dive: 7, cleared: false, build: ["daisy-zapper"] };
  const early = reportModel({ ...base, tierReached: 2, layersBroken: 0 }, { subject: "1", discoveries: [], metBoss: true });
  assert.ok(early.layers.every((l) => l.state === "not reached"));
  assert.equal(early.margin, "the barrier falls to nanites");
  const held = reportModel({ ...base, tierReached: 6, layersBroken: 0 }, { subject: "1", discoveries: [] });
  assert.equal(held.layers[0].state, "resisted");
  assert.equal(held.margin, "the barrier held", "nanites were drafted: no 'needed nanites'");
  const bare = reportModel({ ...base, build: [], tierReached: 6, layersBroken: 0 }, { subject: "1", discoveries: [] });
  assert.equal(bare.margin, "needed nanites for the barrier");
});

test("the closing line names the streak and the time to tomorrow's specimen", () => {
  assert.equal(nextLine(1, 3 * 3600e3 + 5 * 60e3), "streak 1 day · next specimen in 03:05");
  assert.equal(nextLine(4, 59 * 60e3 + 1), "streak 4 days · next specimen in 01:00");
});

test("cleared report", () => {
  const r = { key: "2026-10-28", dive: 8, cleared: true, clearTime: 184, layersBroken: 3, tierReached: 6, build: [], stats: { kills: 212, time: 184, weapon: "rifle" } };
  const m = reportModel(r, { subject: "0427", discoveries: [] });
  assert.equal(m.stamp, "NEUTRALISED");
  assert.equal(m.margin, "all three. textbook.");
  assert.deepEqual(m.fields, [["Lab depth", "6/6"], ["Outcome", "Specimen down"], ["Time in water", "3:04"], ["Confirmed kills", "212"], ["Issued weapon", "Plasma rifle"]]);
  assert.ok(m.layers.every((l) => l.state === "countered"));
});

test("reactions found by under 5% of subjects are new to science", () => {
  const r = { key: "2026-10-28", dive: 8, cleared: false, tierReached: 6, layersBroken: 1, build: [], reactionIds: ["pinball-blast", "echo-storm"] };
  const table = { n: 600, builds: {}, firstPicks: {}, reactions: { "pinball-blast": 12, "echo-storm": 300 } };
  const m = reportModel(r, { subject: "0427", discoveries: [], table });
  assert.deepEqual(m.reactions.map((x) => x.newToScience), [true, false]);
  assert.deepEqual(m.layers.map((l) => l.state), ["countered", "resisted", "not reached"]);
  assert.ok(m.reactions.every((x) => x.name === x.name.toUpperCase()));
});

test("the Anomaly line comes from the saved result", () => {
  const r = { key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: [], anomaly: { cls: 3, name: "Aberrant", oneIn: 240, rareFact: "x" } };
  assert.deepEqual(reportModel(r, { subject: "0427", discoveries: [] }).anomaly, { name: "ABERRANT", cls: "III", oneIn: 240 });
});

test("Dr. V signs off with the same line for the same day", () => {
  const r = { key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: [] };
  const a = reportModel(r, { subject: "0427", discoveries: [] }).signoff;
  assert.equal(a, reportModel(r, { subject: "0427", discoveries: [] }).signoff);
  assert.match(a, /— Dr\. V$/);
});

test("a practice dive reads as practice, with no dive number", () => {
  const m = reportModel({ key: "2014-03-09", dive: -4614, practice: true, cleared: false, tierReached: 3, build: [] }, { subject: "0427", discoveries: [] });
  assert.equal(m.header.dive, null);
  assert.equal(m.header.label, "Practice dive");
});

const VEY_LOSS = ["you got further than the last one. same time tomorrow.", "i'm still here. the door's still shut. tomorrow, then.", "don't take it hard. most of them never reach me at all."];
const VEY_CLEAR = ["you got through. i heard it from in here.", "you broke it. i watched the whole thing.", "that's the one. stay where you are."];

test("the sign-off is Dr. Vey's, in her voice", () => {
  const model = (r) => reportModel({ key: "2026-10-28", dive: 8, build: [], ...r }, { subject: "1" }).signoff;
  const bare = (s) => s.replace(/ — Dr\. V$/, "");
  const loss = new Set(), clear = new Set();
  for (let d = 1; d <= 28; d++) {
    const key = `2026-10-${String(d).padStart(2, "0")}`;
    loss.add(bare(model({ key, cleared: false, tierReached: 4 })));
    clear.add(bare(model({ key, cleared: true, tierReached: 6 })));
  }
  assert.deepEqual([...loss].sort(), [...VEY_LOSS].sort());
  assert.deepEqual([...clear].sort(), [...VEY_CLEAR].sort());
});

test("a depth-1 death gets the swimming lesson", () => {
  const m = reportModel({ key: "2026-11-04", dive: 7, cleared: false, tierReached: 1, build: [] }, { subject: "1" });
  assert.equal(m.margin, "keep swimming. standing still is how they reach you.");
});

test("deeper deaths keep the layer lesson on the sheet when the layers are there", () => {
  const m = reportModel({ key: "2026-11-04", dive: 7, cleared: false, tierReached: 3, layersBroken: 0, build: [] }, { subject: "1", metBoss: true });
  assert.match(m.margin, /^the \w+ falls to /);
  assert.equal(m.fileLesson, "");
});

test("without layers on the sheet the layer lesson moves into the full file; depth 1 and a clear keep theirs", () => {
  const r = { key: "2026-11-04", dive: 7, cleared: false, layersBroken: 0, build: [] };
  const deep = reportModel({ ...r, tierReached: 3 }, { subject: "1" });
  assert.equal(deep.layersOnSheet, false);
  assert.equal(deep.margin, "");
  assert.match(deep.fileLesson, /^the \w+ falls to /);
  const one = reportModel({ ...r, tierReached: 1 }, { subject: "1" });
  assert.equal(one.margin, "keep swimming. standing still is how they reach you.");
  assert.equal(one.fileLesson, "");
  const won = reportModel({ ...r, tierReached: 6, cleared: true, layersBroken: 3 }, { subject: "1" });
  assert.equal(won.margin, "all three. textbook.");
});

test("layers stay off the sheet until the boss has been met", () => {
  const r = { key: "2026-11-04", dive: 7, cleared: false, build: [] };
  assert.equal(reportModel({ ...r, tierReached: 3 }, { subject: "1", metBoss: false }).layersOnSheet, false);
  assert.equal(reportModel({ ...r, tierReached: 3 }, { subject: "1" }).layersOnSheet, false);
  assert.equal(reportModel({ ...r, tierReached: 3 }, { subject: "1", metBoss: true }).layersOnSheet, true);
  assert.equal(reportModel({ ...r, tierReached: 6 }, { subject: "1" }).layersOnSheet, true);
});

test("an old saved result still reads", () => {
  const m = reportModel({ key: "2026-10-28", cleared: false, tierReached: 2, build: [] }, { subject: "1" });
  assert.ok(m.signoff && m.layers.length === 3);
});

test("the autopsy says Diver and ITEMS LOGGED", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  showResult(root, lossResult, { reveal: false, subject: "0417" }).destroy();
  const text = all(root).map((e) => e.text).join("\n");
  assert.match(text, /Diver 0417/);
  assert.match(text, /ITEMS LOGGED \(1\)/);
  assert.doesNotMatch(text, /Subject|MUTATIONS/);
  assert.match(text, /1 in 240 divers/);
});
