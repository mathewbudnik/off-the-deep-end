import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// A small DOM: enough for the lab scene and home to build.
function fakeDom(t) {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  class El {
    constructor(tag) { this.tagName = tag; this.children = []; this.style = {}; this.className = ""; this.listeners = {}; this.text = ""; this.attrs = {}; this.isConnected = true; }
    set textContent(v) { this.text = String(v); this.children = []; } get textContent() { return this.text + this.children.map((c) => c.textContent).join(" "); }
    appendChild(c) { this.children.push(c); return c; }
    append(...cs) { cs.forEach((c) => this.appendChild(typeof c === "string" ? Object.assign(new El("#text"), { text: c }) : c)); }
    replaceChildren(...cs) { this.children = []; this.append(...cs); }
    remove() {} setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k]; }
    addEventListener(type, fn) { this.listeners[type] = fn; } removeEventListener() {}
    querySelector() { return null; }
    get classList() { const self = this, list = () => self.className.split(" ").filter(Boolean); return { add: (c) => { self.className = [...list(), c].join(" "); }, remove: (c) => { self.className = list().filter((x) => x !== c).join(" "); }, toggle() {}, contains: (c) => list().includes(c) }; }
  }
  globalThis.document = { head: new El("head"), body: new El("body"), getElementById: () => null, createElement: (x) => new El(x), createElementNS: (_n, x) => new El(x) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const all = (el) => [el, ...el.children.flatMap((c) => all(c))];
  return { El, all };
}
const classes = (els) => new Set(els.flatMap((e) => e.className.split(" ").filter(Boolean)));

async function home(t, h = {}, opts = {}) {
  const { El, all } = fakeDom(t);
  const { showHome, homeModel, HOME_MOTION } = await import("../src/ui/home.js");
  const model = homeModel({ todayKey: "2026-01-02", history: opts.history ?? [], profile: { subject: "0427" }, now: new Date(Date.UTC(2026, 0, 2, 12)) });
  const root = new El("div");
  const view = showHome(root, model, { weapon: "pistol", todayKey: "2026-01-02", ...h });
  t.after(() => view.destroy());
  return { root, all, model, HOME_MOTION };
}

test("the lab moves: the diver breathes, the light catches, the console glows and the title settles on the first visit", async (t) => {
  const { root, all } = await home(t, { firstShow: true });
  const c = classes(all(root));
  for (const k of ["hm-idle", "hm-flicker", "hm-glow", "hm-settle", "hm-bubble"]) assert.ok(c.has(k), k);
  assert.ok(!c.has("hm-issued"), "no suit beat without a new suit");
});

test("reduced motion: home has none of the animation classes", async (t) => {
  const { root, all, HOME_MOTION } = await home(t, { reduced: true, firstShow: true, suitIssued: true });
  const c = classes(all(root));
  for (const k of HOME_MOTION) assert.ok(!c.has(k), k);
  assert.ok(all(root).some((e) => e.text === "SUIT ISSUED"), "the suit still says so, without the sweep");
});

test("tapping the glass: the diver looks toward the tap and flinches, bubbles burst, and main gets its sound", async (t) => {
  let glassed = 0;
  const { root, all } = await home(t, { onGlass: () => glassed++ });
  const glass = all(root).find((e) => e.attrs["aria-label"] === "Tap the tank glass");
  const diver = all(root).find((e) => e.attrs["aria-label"] === "The diver inside the containment tank");
  glass.getBoundingClientRect = () => ({ left: 0, top: 0, width: 170, height: 330 });
  glass.listeners.click({ clientX: 20, clientY: 100 });
  assert.equal(glassed, 1);
  assert.equal(diver.style.transform, "scaleX(-1)", "looks left");
  assert.ok(diver.classList.contains("hm-flinch"));
  assert.equal(all(root).filter((e) => e.className === "hm-pop").length, 5);
  diver.listeners.animationend({ animationName: "hm-flinch" });
  assert.ok(!diver.classList.contains("hm-flinch") && diver.classList.contains("hm-idle"), "back to breathing");
  glass.listeners.click({ clientX: 160, clientY: 100 });
  assert.equal(diver.style.transform, "", "looks right");
});

test("a new suit sweeps the tank once; after the dive the tank is empty and has no glass to tap", async (t) => {
  const { root, all } = await home(t, { suitIssued: true });
  assert.ok(classes(all(root)).has("hm-issued"));
  const after = await home(t, {}, { history: [{ key: "2026-01-02", tierReached: 3, cleared: false }] });
  assert.ok(!after.all(after.root).some((e) => e.attrs["aria-label"] === "Tap the tank glass"));
});

test("homeModel is unchanged and main.js feeds the living home", async (t) => {
  const { model } = await home(t);
  assert.deepEqual(Object.keys(model).sort(), ["after", "countdown", "dateLabel", "dive", "file", "outcomeLine", "practiceNote", "practiceOpen", "streakDays", "subject", "tally", "teaser", "title"]);
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /reduced: reducedMotion\(\), firstShow, suitIssued, onGlass/);
});
