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
  assert.equal(t, "DAILY LAB #2026-01-01 · LAB DEPTH 6/6\n■■■■■■  solved in 2:44\nbeat 2:44?");
  for (const word of ["Sentinel", "SENTINEL", "Radiation", "Nanites", "Plasma", "Smoldering", "Daisy"]) assert.ok(!t.includes(word), word);
  assert.ok(!/\p{Extended_Pictographic}/u.test(t), "no emoji");
});

test("victory share card adds the endless line when endless was played", () => {
  const t = shareText({ key: "2026-01-01", build: [], tierReached: 14, cleared: true, clearTime: 164, endless: { tier: 14, bosses: 1 } });
  assert.ok(t.startsWith("DAILY LAB #2026-01-01 · LAB DEPTH 6/6 +8\n"), "endless counts on past 6/6");
  assert.ok(t.endsWith("\nEndless: 1 boss beaten\ngo deeper than +8?"));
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

// The full file (daily cut step 6): the card's FULL FILE key opens the typed autopsy.
const openFile = (root, all) => all(root).find((e) => e.text === "FULL FILE \u203a").listeners.click();
test("the full file reveals one step at a time once it is opened: verdict, each layer, the lesson, the build, the tail", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { showResult, REVEAL_SECONDS, El, all } = await resultDom(t);
  const root = new El("main");
  const view = showResult(root, lossResult, { streakDays: 2 });
  const steps = all(root).filter((e) => e.className === "rp-step");
  assert.deepEqual(steps.map((s) => s.step), ["verdict", "layer", "layer", "layer", "lesson", "build", "tail"]);
  const shown = () => steps.filter((s) => s.style.display !== "none").length;
  assert.equal(shown(), 0, "the card first: the file waits for its key");
  openFile(root, all);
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

// Mathew 2026-11-11 (copy table, docs/2026-11-11-screen-plates-brief.md): the autopsy is the lab's own report and calls you a subject; the debrief speaks to the diver.
test("the autopsy says Subject, the debrief says Diver, and ITEMS LOGGED", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  showResult(root, lossResult, { reveal: false, subject: "0417" }).destroy();
  const text = all(root).map((e) => e.text).join("\n");
  assert.match(text, /Subject 0417/);
  assert.match(text, /DEATH DEBRIEF[\s\S]*Diver 0417/);
  assert.match(text, /Specimen is still in there\. See you tomorrow\. — Dr\. V/);
  assert.match(text, /ITEMS LOGGED \(1\)/);
  assert.doesNotMatch(text, /MUTATIONS/);
  assert.match(text, /1 in 240 divers/);
});

// Career C2 (design 2026-11-09 lab career §5): the Clearance receipt on the report.
const { clearanceFor, levelFor } = await import("../src/career.js");
const awardOf = (result, opts, had) => { const receipt = clearanceFor(result, opts); return { receipt, before: levelFor(had), after: levelFor(had + receipt.total), awarded: true }; };

test("receiptModel: the lines that paid, the streak as a percentage, and the bar for the level the dive ends in", async () => {
  const { receiptModel } = await import("../src/ui/result.js");
  assert.equal(receiptModel(null), null);
  const m = receiptModel(awardOf({ tierReached: 4, cleared: false, layersBroken: 0, eventsWon: 1 }, { streak: 6, newEntries: 1 }, 975 + 28)); // level 7, 28 in
  assert.deepEqual(m.rows, [
    { label: "DEPTH REACHED", count: "4", points: 40 }, { label: "FLOOR EVENTS WON", count: "1", points: 10 },
    { label: "NEW TO THE ARCHIVE", count: "1", points: 25 }, { label: "STREAK · DAY 6", count: "+12%", points: 9 }]);
  assert.equal(m.total, 84);
  assert.deepEqual(m.bar, { level: 7, from: 28 / 250, to: 112 / 250, text: "112 / 250" });
  assert.equal(m.levelUp, false);
  assert.equal(m.stamp, null);
});

test("receiptModel: a level-up stamps the new level and fills its bar from empty; the cap shows a full bar", async () => {
  const { receiptModel } = await import("../src/ui/result.js");
  const up = receiptModel(awardOf({ tierReached: 2 }, {}, 90)); // 90 + 20 = 110: level 2, 10 in
  assert.equal(up.stamp, "CLEARANCE 2 GRANTED");
  assert.deepEqual(up.bar, { level: 2, from: 0, to: 10 / 125, text: "10 / 125" });
  const top = receiptModel(awardOf({ tierReached: 2 }, {}, 36000));
  assert.deepEqual([top.bar.level, top.bar.from, top.bar.to, top.stamp], [50, 1, 1, null]);
  const reopened = receiptModel({ ...awardOf({ tierReached: 2 }, {}, 90), before: levelFor(110), awarded: false }); // storage.awardDive on a day already paid
  assert.deepEqual([reopened.stamp, reopened.bar.from, reopened.bar.to], [null, 10 / 125, 10 / 125]);
});

test("the receipt is its own step before the tail, shows every row and the total, and is absent without a career", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  const view = showResult(root, lossResult, { career: awardOf(lossResult, { streak: 2 }, 90) });
  const steps = all(root).filter((e) => e.className === "rp-step");
  assert.deepEqual(steps.map((s) => s.step).slice(-2), ["clearance", "tail"]);
  const text = steps.at(-2).textContent;
  for (const want of ["CLEARANCE RECEIPT", "DEPTH REACHED", "LAYERS BROKEN", "STREAK · DAY 2", "+78", "GRANTED"]) assert.ok(text.includes(want), want);
  assert.ok(!text.includes("ENDLESS"), "lines that paid nothing are left out");
  view.destroy();
  const none = new El("main");
  showResult(none, lossResult).destroy();
  assert.ok(!all(none).some((e) => e.step === "clearance"));
});

test("the receipt names each suit issued on the dive: by the level crossed, or by its feat", async () => {
  const { receiptModel } = await import("../src/ui/result.js");
  const lv = (level) => ({ level, into: 0, need: 100 });
  const award = (from, to, feats = []) => ({ receipt: { lines: [], total: 0 }, before: lv(from), after: lv(to), feats });
  assert.deepEqual(receiptModel(award(4, 5)).notes, ["SUIT ISSUED · BURN TEAM"]);
  assert.deepEqual(receiptModel(award(9, 16)).notes, ["SUIT ISSUED · TAGGED", "SUIT ISSUED · FIELD MEDIC"]);
  assert.deepEqual(receiptModel(award(5, 6)).notes, []);
  assert.deepEqual(receiptModel(award(7, 7, [{ id: "strain-vector", title: "VECTOR BREAKER" }])).notes, ["FEAT RECORDED · VECTOR BREAKER", "SUIT ISSUED · VECTOR LIME"]);
});

test("the receipt names a new rank title, each feat first met and the suit issued at that level", async (t) => {
  const { receiptModel, showResult, El, all } = await resultDom(t);
  const award = { ...awardOf(lossResult, {}, 500), rankTitle: "LAB TECH", feats: [{ id: "steady-hands", title: "STEADY HANDS" }] };
  assert.deepEqual(receiptModel(award).notes, ["TITLE ISSUED · LAB TECH", "FEAT RECORDED · STEADY HANDS", "SUIT ISSUED · BURN TEAM"]);
  assert.deepEqual(receiptModel(awardOf(lossResult, {}, 500)).notes, ["SUIT ISSUED · BURN TEAM"], "the dive crosses Clearance 5");
  const root = new El("main");
  showResult(root, lossResult, { career: award, reveal: false }).destroy();
  assert.deepEqual(all(root).filter((e) => e.className === "rp-note").map((e) => e.textContent), ["TITLE ISSUED · LAB TECH", "FEAT RECORDED · STEADY HANDS", "SUIT ISSUED · BURN TEAM"]);
});

// Polish P5: the living autopsy.
const pm = { killer: { name: "LUNGER", sprite: "mutants/lunger_idle.png", depth: 5 }, rows: [{ id: "weapon", label: "DART GUN", amount: 900, share: 0.75 }, { id: "items", label: "Items", amount: 300, share: 0.25 }] };

test("a death names its killer on the verdict and the full file lists the damage by source", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const stored = JSON.stringify(lossResult);
  const root = new El("main");
  showResult(root, lossResult, { reveal: false, postmortem: pm }).destroy();
  const text = root.textContent;
  assert.match(text, /Terminated by LUNGER · lab depth 5/);
  assert.ok(all(root).some((e) => e.className === "rp-kpic"), "the killer's sprite");
  assert.match(text, /DAMAGE BY SOURCE/);
  assert.equal(all(root).filter((e) => e.className === "rp-row rp-dmg").length, 2);
  assert.match(text, /75%/);
  assert.equal(JSON.stringify(lossResult), stored, "the result itself is untouched");
  const boss = new El("main");
  showResult(boss, lossResult, { reveal: false, postmortem: { ...pm, killer: { boss: true, name: null, sprite: "x", depth: 6 } } }).destroy();
  assert.match(boss.textContent, /Terminated by THE [A-Z ]+ · lab depth 6/, "the boss goes by its strain name");
  const won = new El("main");
  showResult(won, { ...lossResult, cleared: true, layersBroken: 3 }, { reveal: false, postmortem: pm }).destroy();
  assert.doesNotMatch(won.textContent, /Terminated by/, "a clear has no killer");
  const old = new El("main");
  showResult(old, lossResult, { reveal: false }).destroy();
  assert.doesNotMatch(old.textContent, /Terminated by|DAMAGE BY SOURCE/, "a file reopened without the fight's tally shows neither");
});

test("the receipt ticks in line by line, a tap lands it at once, and reduced motion shows it whole", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { showResult, REVEAL_SECONDS, RECEIPT_ROW_MS, El, all } = await resultDom(t);
  const career = awardOf(lossResult, { streak: 2 }, 90);
  const play = () => {
    const root = new El("main");
    const view = showResult(root, lossResult, { career });
    openFile(root, all);
    const steps = all(root).filter((e) => e.className === "rp-step");
    const rows = () => all(steps.find((s) => s.step === "clearance")).filter((e) => e.className === "rp-row" && e.children.length === 4);
    const total = () => all(root).find((e) => e.className === "rp-total").text;
    return { root, view, steps, rows, total };
  };
  const a = play();
  for (let i = 0; i < a.steps.length - 2; i++) t.mock.timers.tick(REVEAL_SECONDS * 1000); // up to the receipt
  assert.ok(a.rows().length >= 2);
  assert.equal(a.rows().filter((r) => r.style.visibility === "hidden").length, a.rows().length - 1, "the first line is in, the rest wait");
  assert.equal(a.total(), "+0");
  t.mock.timers.tick(RECEIPT_ROW_MS + 1);
  assert.equal(a.rows().filter((r) => r.style.visibility === "hidden").length, a.rows().length - 2, "one line at a time");
  all(a.root).find((e) => e.className === "rp-sheet").listeners.click();
  assert.ok(a.rows().every((r) => r.style.visibility === ""));
  assert.equal(a.total(), `+${career.receipt.total}`, "a tap lands the total");
  a.view.destroy();
  globalThis.matchMedia = () => ({ matches: true });
  t.after(() => { delete globalThis.matchMedia; });
  const b = play();
  for (let i = 0; i < b.steps.length - 2; i++) t.mock.timers.tick(REVEAL_SECONDS * 1000);
  assert.ok(b.rows().every((r) => r.style.visibility !== "hidden"), "reduced motion: no tick-in");
  assert.equal(b.total(), `+${career.receipt.total}`);
  b.view.destroy();
});

// Mathew 2026-11-11 (mock-ups): the autopsy is read on the terminal, then the debrief console comes on with the buttons.
test("after a clear the debrief is a FIELD DEBRIEF: STRAIN DESTROYED and Vey's line for a clear", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  showResult(root, { ...lossResult, cleared: true, layersBroken: 3 }, { reveal: false, subject: "0417" }).destroy();
  const text = all(root).map((e) => e.text).join("\n");
  assert.match(text, /FIELD DEBRIEF/);
  assert.match(text, /STRAIN DESTROYED/);
  assert.match(text, /Closer than anyone has come\. Tomorrow, then\. — Dr\. V/);
  assert.doesNotMatch(text, /DEATH DEBRIEF|See you tomorrow/);
});

test("the result opens on the card; FULL FILE opens the report, taps on it never leave it, and BACK returns to the card", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const deb = (root) => all(root).find((e) => e.className === "rp-debrief");
  const a = new El("main");
  const va = showResult(a, lossResult, { reveal: true, onBack() {} });
  assert.equal(deb(a).style.display, "", "the card shows first, with the bay's keys");
  for (const s of ["LAB DEPTH", "in the water"]) assert.match(a.textContent, new RegExp(s));
  openFile(a, all);
  assert.equal(deb(a).style.display, "none", "the full file is up");
  const sheet = all(a).find((e) => e.className === "rp-sheet");
  sheet.listeners.click(); // shows it all
  sheet.listeners.click(); // a second tap is reading, not leaving
  assert.equal(deb(a).style.display, "none", "the finished report stays up");
  assert.ok(all(a).filter((e) => e.className === "rp-step").every((s) => s.style.display !== "none"));
  all(a).find((e) => e.text === "\u2039 BACK").listeners.click();
  assert.equal(deb(a).style.display, "", "BACK goes to the card");
  va.destroy();
  const c = new El("main");
  showResult(c, lossResult, { reveal: false }).destroy();
  assert.equal(deb(c).style.display, "", "a returning view opens on the card too");
});

test("the card names the killer, the lesson, the build and DIVE AGAIN; watch lives in the full file", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  showResult(root, lossResult, { reveal: false, postmortem: pm, onPractice() {}, onWatch() {} }).destroy();
  const card = all(root).find((e) => String(e.className).includes("rp-card"));
  assert.match(card.textContent, /Terminated by LUNGER/);
  assert.ok(all(card).some((e) => e.className === "rp-cardbuild"), "the build as one row of icons");
  assert.doesNotMatch(card.textContent, /watch your dive|CLEARANCE/, "the rest is one key away");
  let dived = 0;
  const root2 = new El("main");
  const view = showResult(root2, lossResult, { reveal: false, postmortem: pm, onPractice() { dived++; } });
  const again = all(root2).find((e) => e.className === "rp-again");
  assert.equal(again.text, "DIVE AGAIN");
  assert.match(all(root2).find((e) => String(e.className).includes("rp-card")).textContent, /DIVE AGAIN \u00b7 unranked/, "one line: it says it does not count");
  again.listeners.click();
  assert.equal(dived, 1, "one tap from the death card dives again");
  view.destroy();
  const root3 = new El("main");
  showResult(root3, lossResult, { reveal: false, postmortem: pm }).destroy();
  assert.equal(all(root3).some((e) => e.className === "rp-again"), false, "no handler, no key");
  const tail = all(root).find((e) => e.step === "tail");
  assert.match(tail.textContent, /dive today again/);
  assert.match(tail.textContent, /watch your dive/);
});

test("the bay's keys: SHARE, BOARD and back to lab sit in their sockets; a key with no handler is left out", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  showResult(root, lossResult, { reveal: false, onBack() {} }).destroy();
  const keys = all(root).filter((e) => e.className === "rp-socket").map((e) => e.text);
  assert.deepEqual(keys, ["SHARE", "back to lab"]);
});

// S8: one thing per death. A newcomer killed on floors 2-5 gets the one move that beats what killed them, in Dr. V's hand.
test("a newcomer's death on floors 2-5 teaches the move against its killer; the layer lesson stays in the file", async () => {
  const { DEATH_LESSONS } = await import("../src/ui/result.js");
  const { ENEMY_TYPES } = await import("../src/waves.js");
  assert.deepEqual(Object.keys(DEATH_LESSONS).sort(), Object.keys(ENEMY_TYPES).filter((t) => t !== "boss").sort(), "every enemy type has its lesson (a boss death is past the newcomer's floors)");
  for (const line of Object.values(DEATH_LESSONS)) {
    assert.equal(line, line.toLowerCase(), "Dr. V writes lowercase");
    assert.doesNotMatch(line, /!|tip|→/i, "no exclamation, no 'tip', no arrows");
    assert.ok(line.length <= 72, line);
  }
  const run = { key: "2026-10-28", dive: 8, cleared: false, tierReached: 3, build: [] };
  const m = reportModel(run, { subject: "1", discoveries: [], killer: { type: "lunger", name: "LUNGER", depth: 3 } });
  assert.equal(m.margin, DEATH_LESSONS.lunger);
  assert.match(m.fileLesson, /^the [a-z]+ falls to [a-z]+$/, "the layer lesson still sits in the full file");
  assert.equal(reportModel({ ...run, tierReached: 1 }, { subject: "1", discoveries: [], endedBy: { type: "lunger" } }).margin, "keep swimming. standing still is how they reach you.", "floor 1 keeps its own line");
  assert.equal(reportModel(run, { subject: "1", discoveries: [], metBoss: true, endedBy: { type: "lunger" } }).margin, m.fileLesson, "a diver who has met the boss gets the layer lesson instead");
});

// Viral loop V2: the share is a dare. It says how the run ended (never naming the strain), then asks the reader back; a ranked run's link carries its id.
test("the share ends on a dare and says how it ended, never naming the strain", async () => {
  const { endLine, dareLine, withLink } = await import("../src/ui/result.js");
  const base = { key: "2026-01-05", dive: 9, build: [], cleared: false };
  assert.equal(endLine({ ...base, tierReached: 3, endedBy: { type: "lunger" } }), "killed by a lunger on deck 3");
  assert.equal(endLine({ ...base, tierReached: 6, layersBroken: 1, endedBy: { boss: true } }), "the boss took me on layer 2 of 3");
  assert.equal(endLine({ ...base, tierReached: 2 }), "terminated", "an old result has no killer");
  assert.equal(dareLine({ ...base, tierReached: 4 }), "can you get deeper?");
  assert.equal(dareLine({ ...base, tierReached: 6 }), "can you break it?");
  assert.equal(dareLine({ ...base, cleared: true, clearTime: 200 }), "beat 3:20?");
  const t = shareText({ ...base, tierReached: 6, layersBroken: 2, endedBy: { boss: true } });
  assert.equal(t, "DAILY LAB #9 · LAB DEPTH 6/6\n■■■■■■  the boss took me on layer 3 of 3\nBuild: no items\ncan you break it?");
  assert.doesNotMatch(t, /SENTINEL|Sentinel/);
  const loc = { protocol: "https:", hostname: "daily-lab.pages.dev", origin: "https://daily-lab.pages.dev", pathname: "/" };
  assert.equal(withLink("x", loc, "run-1"), "x\nhttps://daily-lab.pages.dev/?r=run-1");
  assert.equal(withLink("x", loc), "x\nhttps://daily-lab.pages.dev/");
});

test("with no board the bay's middle key dives again; with a board it stays BOARD", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  let again = 0;
  showResult(root, lossResult, { reveal: false, onPractice: () => again++, onBack() {} });
  const key = all(root).find((e) => e.className === "rp-socket" && e.text === "dive again");
  assert.ok(key, "the middle socket is filled");
  key.listeners.click();
  assert.equal(again, 1);
  const two = new El("main");
  showResult(two, lossResult, { reveal: false, onPractice() {}, onBoard() {}, onBack() {} });
  assert.ok(!all(two).some((e) => e.className === "rp-socket" && e.text === "dive again"));
  assert.ok(all(two).some((e) => e.className === "rp-socket" && e.text === "BOARD"));
});

test("an unranked result has no dead key: the left dives again, the middle opens the full file, and it names its killer", async (t) => {
  const { showResult, El, all } = await resultDom(t);
  const root = new El("main");
  let again = 0;
  showResult(root, lossResult, { reveal: false, transmit: false, onPractice: () => again++, onBack() {}, postmortem: { killer: { name: "SWARMER", sprite: "x.png" }, rows: [] } });
  const keys = all(root).filter((e) => e.className === "rp-socket").map((e) => e.text);
  assert.deepEqual(keys, ["dive again", "full file", "back to lab"]);
  all(root).find((e) => e.className === "rp-socket" && e.text === "dive again").listeners.click();
  assert.equal(again, 1);
  assert.match(all(root).find((e) => e.className === "rp-killer").textContent, /Terminated by SWARMER/);
});
