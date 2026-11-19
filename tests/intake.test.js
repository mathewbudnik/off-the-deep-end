import { test } from "node:test";
import assert from "node:assert/strict";
import { inkLength, isSigned, SIGNED_MIN_INK, WAIVER, waiverState, countLine, printName, NAME_ERRORS } from "../src/ui/intake.js";
const SCRIBBLE = [[[10, 60], [60, 20], [110, 70], [160, 30]]];

test("ink length sums each stroke's segments", () => {
  assert.equal(inkLength([[[0, 0], [3, 4]]]), 5);
  assert.equal(inkLength([[[0, 0], [3, 4]], [[10, 10], [10, 20]]]), 15);
  assert.equal(inkLength([]), 0);
  assert.equal(SIGNED_MIN_INK, 120);
});

test("a dot cluster is not a signature; one long scribble is", () => {
  const dots = [Array.from({ length: 10 }, (_, i) => [50 + (i % 2), 40 + (i % 3)])];
  assert.ok(!isSigned(dots));
  assert.ok(isSigned([[[10, 60], [60, 20], [110, 70], [160, 30]]]));
});

test("the waiver says exactly what the design fixed", () => {
  assert.equal(WAIVER.header, "ABYSSAL RECOVERY CO. · FORM 7 · REV. 31");
  assert.equal(WAIVER.title, "DIVER RELEASE");
  assert.equal(WAIVER.job, "Recover Dr. Vey and compound HV-1 from Station 4.");
  assert.deepEqual(WAIVER.ticks, ["I am not infected.", "I will take what the station's dispensary gives me.", "I understand Station 4 has been sealed since March."]);
  assert.equal(WAIVER.tickLabel, "TICK EACH");
  assert.equal(WAIVER.pay, "Fee, plus the first dose of HV-1.");
  assert.equal(WAIVER.payLabel, "PAYMENT");
  assert.equal(WAIVER.countLabel, "DIVERS ON THIS FORM TODAY");
  assert.equal(WAIVER.sigLabel, "SIGNATURE OF DIVER");
  assert.equal(WAIVER.footer, "Previous revisions of this form are void. Do not ask about revisions 1 to 30.");
});

test("the pad takes ink only once every box is ticked", () => {
  assert.equal(waiverState({ ticks: [true, true, false], strokes: [] }).padEnabled, false);
  assert.equal(waiverState({ ticks: [true, true, true], strokes: [] }).padEnabled, true);
  assert.equal(waiverState({ ticks: [true, true, true], strokes: [] }).canEnter, false);
  assert.equal(waiverState({ ticks: [true, true, true], strokes: SCRIBBLE }).canEnter, true);
});

test("unticking a box after signing hides the button", () => {
  assert.equal(waiverState({ ticks: [true, false, true], strokes: SCRIBBLE }).canEnter, false);
});

test("read-only shows everything ticked and always allows back", () => {
  const s = waiverState({ ticks: [false, false, false], strokes: [], readOnly: true });
  assert.deepEqual(s, { padEnabled: false, canEnter: true, ticked: [true, true, true] });
});

test("the count line is hidden without a count", () => {
  assert.equal(countLine(null), null);
  assert.equal(countLine(undefined), null);
  assert.equal(countLine(NaN), null);
  assert.equal(countLine(1204), "1,204");
  assert.equal(countLine(0), "0");
});

test("the old intake copy is gone", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/ui/intake.js", import.meta.url), "utf8");
  for (const gone of ["NEW SUBJECT INTAKE", "Operating the subject", "consent to release", "ADMITTED", "— Dr. V", "Assigned number"]) assert.ok(!src.includes(gone), gone);
});

// Polish P7: the living intake. A small DOM with an svg that reports a 252 x 92 box.
function fakeDom(t) {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  class El {
    constructor(tag) { this.tagName = tag; this.children = []; this.style = {}; this.className = ""; this.listeners = {}; this.text = ""; this.attrs = {}; }
    set textContent(v) { this.text = String(v); this.children = []; } get textContent() { return this.text + this.children.map((c) => c.textContent).join(" "); }
    appendChild(c) { this.children.push(c); return c; }
    append(...cs) { cs.forEach((c) => this.appendChild(typeof c === "string" ? Object.assign(new El("#text"), { text: c }) : c)); }
    replaceChildren(...cs) { this.children = cs; } get firstChild() { return this.children[0] ?? null; }
    remove() {} setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k]; } removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(type, fn) { this.listeners[type] = fn; } removeEventListener() {}
    getBoundingClientRect() { return { left: 0, top: 0, width: 252, height: 92 }; }
    get classList() { const self = this, list = () => self.className.split(" ").filter(Boolean); return { add: (c) => { if (!list().includes(c)) self.className = [...list(), c].join(" "); }, remove: (c) => { self.className = list().filter((x) => x !== c).join(" "); }, toggle() {}, contains: (c) => list().includes(c) }; }
  }
  globalThis.document = { head: new El("head"), getElementById: () => null, createElement: (x) => new El(x), createElementNS: (_n, x) => new El(x) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const all = (el) => [el, ...el.children.flatMap((c) => all(c))];
  return { El, all };
}
async function intake(t, opts = {}, h = {}) {
  const { El, all } = fakeDom(t);
  const mod = await import("../src/ui/intake.js");
  const root = new El("main");
  const view = mod.showIntake(root, { date: "11 NOV", ...opts }, h);
  t.after(() => view.destroy());
  const find = (pred) => all(root).find(pred);
  const svg = find((e) => e.tagName === "svg");
  const sign = () => { svg.listeners.pointerdown({ clientX: 10, clientY: 60 }); for (const [x, y] of [[60, 20], [110, 70], [160, 30], [200, 60]]) svg.listeners.pointermove({ clientX: x, clientY: y }); svg.listeners.pointerup(); };
  const rows = all(root).filter((e) => e.className === "in-trow");
  const checked = () => rows.map((r) => r.children[0].children.length > 0);
  const tickAll = () => rows.forEach((r) => r.listeners.click());
  return { ...mod, root, all, find, svg, sign, rows, checked, tickAll, enter: find((e) => e.className === "in-enter") };
}

test("each box is ticked by hand with a pop and a sound; the pad and ENTER THE LAB wait for all three", async (t) => {
  let ticked = 0;
  const f = await intake(t, {}, { onTick: () => ticked++ });
  assert.equal(f.rows.length, 3);
  assert.deepEqual(f.checked(), [false, false, false], "nothing ticks itself");
  assert.ok(f.find((e) => /\bin-slide\b/.test(e.className)), "the form slides out of the tray");
  f.sign();
  assert.equal(f.enter.style.visibility, "hidden", "the pad is locked until every box is ticked");
  f.rows[0].listeners.click();
  assert.ok(f.rows[0].children[0].children[0].className.includes("in-pop"), "the tick pops in");
  f.rows[0].listeners.click(); f.rows[0].listeners.click(); // untick, tick again
  f.rows[1].listeners.click(); f.rows[2].listeners.click();
  assert.equal(ticked, 4, "a sound for each tick, none for an untick");
  assert.deepEqual(f.checked(), [true, true, true]);
  f.sign();
  assert.equal(f.enter.style.visibility, "visible");
});

test("the flag points at the pad once it opens and peels off when signed; ENTER THE LAB tears the copy off before onDone", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let done = null;
  const f = await intake(t, {}, { onDone: (s) => { done = s; } });
  const flag = f.find((e) => e.text === "SIGN HERE");
  assert.equal(flag.style.display, "none", "no flag over a locked pad");
  f.tickAll();
  assert.equal(flag.style.display, "flex");
  f.sign();
  assert.ok(flag.classList.contains("in-peel"));
  f.find((e) => e.className === "in-clear").listeners.click();
  assert.ok(!flag.classList.contains("in-peel"), "CLEAR brings it back");
  f.sign();
  f.enter.listeners.click();
  assert.ok(f.find((e) => /\bin-form\b/.test(e.className)).classList.contains("in-tear"));
  assert.equal(done, null, "the copy is still falling");
  f.enter.listeners.click();
  t.mock.timers.tick(f.TEAR_MS);
  assert.ok(isSigned(done));
});

test("read-only (how to?) and reduced motion: no animation", async (t) => {
  for (const opts of [{ readOnly: true, signature: [[[10, 60], [60, 20], [110, 70], [160, 30]]] }, { reduced: true }]) {
    let done = 0, back = 0;
    const f = await intake(t, opts, { onDone: () => done++, onBack: () => back++ });
    if (opts.reduced) { f.tickAll(); f.sign(); }
    const cls = new Set(f.all(f.root).flatMap((e) => e.className.split(" ")));
    for (const k of f.INTAKE_MOTION) assert.ok(!cls.has(k), `${k} with ${JSON.stringify(Object.keys(opts))}`);
    assert.equal(f.enter.style.visibility, "visible");
    f.enter.listeners.click();
    if (opts.reduced) assert.equal(done, 1, "no tear: straight in"); else assert.equal(back, 1);
  }
});

// PRINT NAME (playtest 2026-11-19): the board's name is asked for on the waiver while the game-given one still stands.
test("a printed name is what the board can store: spaces become underscores, anything else is dropped, 16 at most", () => {
  assert.equal(printName("Mat Budnik!"), "Mat_Budnik");
  assert.equal(printName("  ab  "), "__ab__");
  assert.equal(printName("x".repeat(30)).length, 16);
});

test("asked for a name, the form needs a valid one before ENTER THE LAB shows", () => {
  const base = { ticks: [true, true, true], strokes: SCRIBBLE, askName: true };
  assert.equal(waiverState({ ...base, name: "" }).canEnter, false);
  assert.equal(waiverState({ ...base, name: "ab" }).canEnter, false, "3 characters at least");
  assert.equal(waiverState({ ...base, name: "diver_7" }).canEnter, true);
  assert.equal(waiverState({ ticks: [true, true, true], strokes: SCRIBBLE }).canEnter, true, "not asked: no name needed");
});

test("the name is filed on ENTER THE LAB: a taken name keeps you on the form with the reason, an unreachable board lets you in", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let done = null, answer = { error: "taken" };
  const asked = [];
  const f = await intake(t, { askName: true }, { onName: async (n) => { asked.push(n); return answer; }, onDone: (s, n) => { done = n; } });
  const input = f.find((e) => e.className === "in-name");
  f.tickAll(); f.sign();
  assert.equal(f.enter.style.visibility, "hidden", "no name yet");
  input.value = "Deep Diver"; input.listeners.input();
  assert.equal(input.value, "Deep_Diver");
  assert.equal(f.enter.style.visibility, "visible");
  await f.enter.listeners.click();
  assert.deepEqual(asked, ["Deep_Diver"]);
  assert.ok(f.find((e) => e.className === "in-nerr").textContent.includes(NAME_ERRORS.taken));
  assert.ok(!f.find((e) => /\bin-form\b/.test(e.className)).classList.contains("in-tear"), "still on the form");
  answer = { error: "offline" };
  await f.enter.listeners.click();
  t.mock.timers.tick(f.TEAR_MS);
  assert.equal(done, "Deep_Diver", "in, with the name kept for later");
});
