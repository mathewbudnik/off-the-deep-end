import { test } from "node:test";
import assert from "node:assert/strict";
import { inkLength, isSigned, SIGNED_MIN_INK } from "../src/ui/intake.js";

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

test("the form's controls line matches input.js: drag on the left to swim, tap on the right to dash", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/ui/intake.js", import.meta.url), "utf8");
  assert.match(src, /Drag on the left to swim\. The gun fires itself\. Tap on the right to dash\./);
  assert.doesNotMatch(src, /Drag to swim\.|Tap to dash\./, "the old wording sent players to the wrong side (2026-11-01 playtest)");
});

// Polish P7: the living intake. A small DOM with an svg that reports a 252 x 92 box.
function fakeDom(t) {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  class El {
    constructor(tag) { this.tagName = tag; this.children = []; this.style = {}; this.className = ""; this.listeners = {}; this.text = ""; this.attrs = {}; }
    set textContent(v) { this.text = String(v); this.children = []; } get textContent() { return this.text + this.children.map((c) => c.textContent).join(" "); }
    appendChild(c) { this.children.push(c); return c; }
    append(...cs) { cs.forEach((c) => this.appendChild(typeof c === "string" ? Object.assign(new El("#text"), { text: c }) : c)); }
    remove() {} setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k]; }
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
  const view = mod.showIntake(root, { subject: "0427", date: "11 NOV", ...opts }, h);
  t.after(() => view.destroy());
  const find = (pred) => all(root).find(pred);
  const svg = find((e) => e.tagName === "svg");
  const sign = () => { svg.listeners.pointerdown({ clientX: 10, clientY: 60 }); for (const [x, y] of [[60, 20], [110, 70], [160, 30], [200, 60]]) svg.listeners.pointermove({ clientX: x, clientY: y }); svg.listeners.pointerup(); };
  return { ...mod, root, all, find, svg, sign, enter: find((e) => e.className === "in-enter"), ticks: all(root).filter((e) => /\bin-tick\b/.test(e.className)) };
}

test("every arrangement line is ticked before ENTER shows, in turn or by a tap", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let ticked = 0, stamped = 0;
  const f = await intake(t, {}, { onTick: () => ticked++, onStamp: () => stamped++ });
  assert.equal(f.ticks.length, 5);
  assert.ok(f.ticks.every((b) => !b.classList.contains("on")));
  f.sign();
  assert.equal(stamped, 1, "ADMITTED slams as the signature counts");
  assert.equal(f.enter.style.visibility, "hidden", "signed, but the arrangement is not read yet");
  t.mock.timers.tick(f.SLIDE_MS);
  assert.equal(f.ticks.filter((b) => b.classList.contains("on")).length, 1, "the first line ticks as the form lands");
  f.find((e) => /\bin-line\b/.test(e.className) && e.children[0] === f.ticks[4]).listeners.click();
  assert.ok(f.ticks[4].classList.contains("on"), "a tap ticks a line now");
  for (let i = 0; i < 4; i++) t.mock.timers.tick(f.TICK_MS);
  assert.ok(f.ticks.every((b) => b.classList.contains("on")));
  assert.equal(ticked, 5, "one tick sound per line, none twice");
  assert.equal(f.enter.style.visibility, "visible");
  assert.equal(stamped, 1);
});

test("the stamp slams once, peels the flag, lifts on CLEAR; ENTER tears the copy off before onDone", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let done = null, stamped = 0;
  const f = await intake(t, {}, { onDone: (s) => { done = s; }, onStamp: () => stamped++ });
  const stamp = f.find((e) => /\bin-stamp\b/.test(e.className)), flag = f.find((e) => e.text === "SIGN HERE");
  f.sign();
  assert.ok(stamp.classList.contains("in-slam") && flag.classList.contains("in-peel"));
  f.sign();
  assert.equal(stamped, 1, "more ink does not stamp again");
  f.find((e) => e.className === "in-clear").listeners.click();
  assert.ok(!stamp.classList.contains("in-slam") && !flag.classList.contains("in-peel"));
  f.sign();
  assert.equal(stamped, 2, "a fresh signature stamps again");
  for (let i = 0; i < 6; i++) t.mock.timers.tick(f.TICK_MS); // every line read
  f.enter.listeners.click();
  const form = f.find((e) => /\bin-form\b/.test(e.className));
  assert.ok(form.classList.contains("in-tear"));
  assert.equal(done, null, "the copy is still falling");
  t.mock.timers.tick(f.TEAR_MS);
  assert.ok(isSigned(done));
});

test("read-only (how to?) and reduced motion: no animation, every line already ticked", async (t) => {
  for (const opts of [{ readOnly: true, signature: [[[10, 60], [60, 20], [110, 70], [160, 30]]] }, { reduced: true }]) {
    let done = 0, back = 0;
    const f = await intake(t, opts, { onDone: () => done++, onBack: () => back++ });
    const cls = new Set(f.all(f.root).flatMap((e) => e.className.split(" ")));
    for (const k of f.INTAKE_MOTION) assert.ok(!cls.has(k), `${k} with ${JSON.stringify(Object.keys(opts))}`);
    assert.ok(f.ticks.every((b) => b.classList.contains("on")));
    if (opts.reduced) { f.sign(); assert.equal(f.enter.style.visibility, "visible"); f.enter.listeners.click(); assert.equal(done, 1, "no tear: straight in"); }
    else { assert.equal(f.enter.style.visibility, "visible"); f.enter.listeners.click(); assert.equal(back, 1); }
  }
});
