import { test } from "node:test";
import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { buildDay } from "../src/daily.js";
import { getAugment } from "../src/augments.js";
import { createMusic } from "../src/audio.js";
import { showLab } from "../src/ui/lab.js";

// Only the DOM surface used by showLab; events and the clock use Node's implementations.
class Element extends EventTarget {
  constructor(tag) {
    super();
    this.tagName = tag;
    this.children = [];
    this.style = {};
    this.className = "";
    this.attributes = new Map();
    this.disabled = false;
  }
  get classList() {
    const has = (c) => this.className.split(/\s+/).includes(c);
    const toggle = (c, on = !has(c)) => {
      const classes = new Set(this.className.split(/\s+/).filter(Boolean));
      if (on) classes.add(c); else classes.delete(c);
      this.className = [...classes].join(" ");
      return on;
    };
    return { contains: has, toggle, add: (c) => toggle(c, true), remove: (c) => toggle(c, false) };
  }
  set textContent(text) { this.replaceChildren(); this.text = String(text); }
  get textContent() { return (this.text || "") + this.children.map((c) => c.textContent).join(""); }
  appendChild(child) { child.remove(); this.children.push(child); child.parent = this; return child; }
  append(...children) { children.forEach((c) => this.appendChild(c)); }
  replaceChildren(...children) {
    for (const c of this.children) c.parent = null;
    this.children = []; this.text = ""; this.append(...children);
  }
  remove() {
    if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = null;
  }
  replaceWith(next) {
    const parent = this.parent, index = parent.children.indexOf(this);
    next.remove(); parent.children[index] = next; next.parent = parent; this.parent = null;
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  querySelectorAll(selector) {
    const matches = (c) => selector[0] === "." ? c.classList.contains(selector.slice(1))
      : selector[0] === "#" ? c.id === selector.slice(1) : c.tagName === selector;
    return this.children.flatMap((c) => [...(matches(c) ? [c] : []), ...c.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  getBoundingClientRect() { return { left: 50, top: 50, right: 150, bottom: 150 }; }
}

function event(target, type, props = {}) {
  const e = Object.assign(new Event(type, { cancelable: true }), props);
  target.dispatchEvent(e);
  return e;
}

function setup(t, reducedMotion = false) {
  const music = createMusic(); // Register the existing instance before browser globals install gesture listeners.
  const head = new Element("head"), body = new Element("body"), win = new EventTarget();
  const globals = {
    document: { head, body, createElement: (tag) => new Element(tag), getElementById: (id) => head.querySelector(`#${id}`) },
    window: win,
    matchMedia: (query) => ({ matches: query === "(prefers-reduced-motion: reduce)" && reducedMotion }),
  };
  for (const [name, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value, writable: true });
    t.after(() => { if (previous) Object.defineProperty(globalThis, name, previous); else delete globalThis[name]; });
  }
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: 10_000 });
  const pending = new Set(), scheduled = [];
  for (const kind of ["Timeout", "Interval"]) {
    const schedule = globalThis[`set${kind}`], cancel = globalThis[`clear${kind}`];
    t.mock.method(globalThis, `set${kind}`, (fn, ms, ...args) => {
      scheduled.push({ kind, ms });
      const id = schedule(() => { if (kind === "Timeout") pending.delete(id); fn(...args); }, ms);
      pending.add(id);
      return id;
    });
    t.mock.method(globalThis, `clear${kind}`, (id) => { pending.delete(id); cancel(id); });
  }
  const day = buildDay("2026-10-25");
  // Reverse the seeded pool so lock order must follow rarity, not DOM position.
  day.labPool.reverse();
  const originalDay = structuredClone(day), releases = [];
  t.mock.method(Math, "random", () => { throw new Error("Lab visuals must not consume random draws"); });
  const root = new Element("main");
  body.appendChild(root);
  const cues = [];
  // Observe the real module's routing to its existing music instance, without creating audio resources.
  t.mock.method(music, "playReelTick", (progress, locked = false) => {
    cues.push({ at: Date.now(), progress, locked });
  });
  const view = showLab(root, day, (owned) => releases.push(new Map(owned)));
  t.after(() => view.destroy());
  const cards = root.querySelectorAll(".dl-card");
  return {
    root, cards, day, originalDay, releases, pending, scheduled, cues, view, body, win,
    release: root.querySelector("button"), time: root.querySelector(".dl-time"),
    advance: (ms) => t.mock.timers.tick(ms),
    common: cards[day.labPool.findIndex((id) => getAugment(id).tier === "common")],
  };
}

function ready(lab) {
  const start = Date.now();
  while (lab.release.disabled && Date.now() - start < 1200) lab.advance(1);
  assert.equal(lab.release.disabled, false, "reveal must finish within 1.2 seconds");
  return Date.now() - start;
}

function tap(lab, card) {
  event(card, "pointerdown", { pointerId: 1, clientX: 0, clientY: 0 });
  event(card, "mousedown", { clientX: 0, clientY: 0 });
  event(lab.win, "pointerup", { pointerId: 1, clientX: 0, clientY: 0 });
  event(card, "mouseup", { clientX: 0, clientY: 0 });
  event(card, "click", { detail: 1 });
}

test("reel audio ticks once per 70ms interval with rising elapsed progress and a cue for every lock", (t) => {
  const lab = setup(t);
  const start = Date.now();
  assert.equal(lab.scheduled.length, 13, "only the existing reel interval and twelve lock timeouts are scheduled");
  lab.advance(69);
  assert.deepEqual(lab.cues, []);
  lab.advance(1);
  assert.deepEqual(lab.cues, [{ at: start + 70, progress: 70 / 1200, locked: false }]);
  ready(lab);
  assert.equal(Date.now() - start, 1200);
  const ticks = lab.cues.filter((cue) => !cue.locked);
  assert.deepEqual(ticks.map((cue) => cue.at - start), Array.from({ length: 17 }, (_, i) => 70 * (i + 1)));
  const locks = lab.cues.filter((cue) => cue.locked);
  assert.equal(locks.length, 12);
  assert.equal(locks[0].at - start, 300);
  assert.equal(locks.at(-1).at - start, 1200);
  assert.equal(locks.at(-1).progress, 1);
  for (const [i, cue] of lab.cues.entries()) {
    assert.equal(cue.progress, (cue.at - start) / 1200);
    assert.ok(cue.progress >= 0 && cue.progress <= 1);
    if (i) assert.ok(cue.progress > lab.cues[i - 1].progress);
  }
  assert.deepEqual(lab.scheduled.filter(({ kind }) => kind === "Interval").map(({ ms }) => ms), [70, 250]);
  assert.equal(lab.scheduled.length, 14, "choices add only their existing clock interval");
  assert.deepEqual(lab.day, lab.originalDay);
});

test("reel cue progress clamps clock jumps to zero and one", (t) => {
  const lab = setup(t), start = Date.now();
  const now = t.mock.method(Date, "now", () => start - 100);
  lab.advance(70);
  now.mock.mockImplementation(() => start + 5000);
  lab.advance(70);
  assert.deepEqual(lab.cues.map(({ progress, locked }) => ({ progress, locked })), [
    { progress: 0, locked: false }, { progress: 1, locked: false },
  ]);
});

test("lab entry spins icons while keeping the actual seeded names, descriptions and prices", (t) => {
  const lab = setup(t);
  const icons = lab.cards.map((c) => c.querySelector(".ic").textContent);
  lab.advance(140);
  assert.notDeepEqual(lab.cards.map((c) => c.querySelector(".ic").textContent), icons);
  const assertOffers = () => lab.cards.forEach((card, i) => {
    const a = getAugment(lab.originalDay.labPool[i]);
    assert.equal(card.querySelector(".nm").textContent, a.name);
    assert.equal(card.querySelector(".ln").textContent, a.line);
    assert.ok(card.querySelector(".pr").textContent.length > 0);
  });
  assertOffers();
  ready(lab);
  assertOffers();
  lab.cards.forEach((c, i) => assert.equal(c.querySelector(".ic").textContent, getAugment(lab.day.labPool[i]).icon));
  assert.deepEqual(lab.day, lab.originalDay);
});

test("cards lock individually from common through rare, prismatic and mythic", (t) => {
  const lab = setup(t), locked = new Map();
  for (let elapsed = 0; elapsed < 1200; elapsed += 10) {
    lab.advance(10);
    lab.cards.forEach((c, i) => {
      if (!c.classList.contains("revealing") && !locked.has(c)) {
        locked.set(c, { tier: getAugment(lab.day.labPool[i]).tier, at: Date.now() });
      }
      if (locked.has(c)) assert.equal(c.querySelector(".ic").textContent, getAugment(lab.day.labPool[i]).icon);
    });
    assert.equal(lab.cues.filter((cue) => cue.locked).length, locked.size, "each rarity lock emits its own cue");
  }
  assert.deepEqual([...locked.values()].map((x) => x.tier), ["common", "common", "common", "common", "common", "rare", "rare", "rare", "rare", "prismatic", "prismatic", "mythic"]);
  assert.equal(new Set([...locked.values()].map((x) => x.at)).size, 12, "each card has its own lock beat");
});

test("buy and release input is ignored until every card has locked", (t) => {
  const lab = setup(t);
  assert.equal(lab.release.disabled, true);
  lab.advance(600); // Some cards have locked, but choosing must still be blocked.
  tap(lab, lab.common);
  event(lab.common, "click", { detail: 0 });
  event(lab.common, "keydown", { key: "Enter" });
  event(lab.common, "keydown", { key: " " });
  event(lab.release, "click"); // Deliberately bypass the native disabled-button guard.
  assert.equal(lab.common.getAttribute("aria-disabled"), "true");
  assert.equal(lab.common.querySelector(".lv").textContent, "");
  assert.equal(lab.releases.length, 0);
  ready(lab);
  event(lab.release, "click");
  assert.deepEqual(lab.releases, [new Map()]);
  assert.equal(lab.pending.size, 0);
});

test("the full 20-second choice clock starts after the entry reveal", (t) => {
  const lab = setup(t);
  assert.ok(ready(lab) > 0);
  assert.equal(lab.time.textContent, "0:20");
  const cues = [...lab.cues];
  lab.advance(1000);
  assert.equal(lab.time.textContent, "0:19");
  lab.advance(18_999);
  assert.equal(lab.releases.length, 0);
  lab.advance(1);
  assert.deepEqual(lab.releases, [new Map()]);
  assert.equal(lab.root.children.length, 0);
  assert.equal(lab.pending.size, 0);
  assert.deepEqual(lab.cues, cues, "the choice clock and auto-release emit no reel cues");
});

test("Enter, Space and touch buy the displayed offer without replaying or resetting the clock", (t) => {
  const lab = setup(t);
  ready(lab);
  const cues = [...lab.cues];
  lab.advance(5000);
  const id = lab.day.labPool[lab.cards.indexOf(lab.common)];
  assert.equal(lab.common.getAttribute("role"), "button");
  assert.equal(lab.common.tabIndex, 0);
  assert.equal(lab.common.getAttribute("aria-disabled"), "false");
  assert.equal(event(lab.common, "keydown", { key: "Enter" }).defaultPrevented, true);
  event(lab.common, "keydown", { key: "Enter", repeat: true });
  event(lab.common, "keydown", { key: "ArrowDown" });
  assert.equal(lab.common.querySelector(".lv").textContent, "Lv1");
  assert.equal(event(lab.common, "keydown", { key: " " }).defaultPrevented, true);
  tap(lab, lab.common);
  assert.equal(lab.common.querySelector(".lv").textContent, "Lv3");
  assert.equal(lab.common.getAttribute("aria-disabled"), "true");
  event(lab.common, "keydown", { key: "Enter" });
  event(lab.common, "click", { detail: 0 });
  assert.equal(lab.release.disabled, false);
  assert.ok(lab.cards.every((c) => !c.classList.contains("revealing")));
  assert.equal(lab.time.textContent, "0:15");
  lab.advance(14_999);
  assert.equal(lab.releases.length, 0);
  lab.advance(1);
  assert.deepEqual(lab.releases, [new Map([[id, 3]])]);
  assert.deepEqual(lab.cues, cues, "purchases must not replay reel audio");
});

test("destroy during reveal cancels every timer and leaves detached controls inert", (t) => {
  const lab = setup(t);
  lab.advance(500);
  assert.ok(lab.cues.some((cue) => !cue.locked));
  assert.ok(lab.cues.some((cue) => cue.locked));
  const cues = [...lab.cues];
  assert.ok(lab.pending.size > 0);
  lab.view.destroy();
  assert.equal(lab.root.children.length, 0);
  assert.equal(lab.pending.size, 0);
  event(lab.release, "click");
  event(lab.common, "keydown", { key: "Enter" });
  event(lab.common, "click", { detail: 0 });
  tap(lab, lab.common);
  lab.advance(60_000);
  lab.view.destroy();
  assert.equal(lab.common.querySelector(".lv").textContent, "");
  assert.equal(lab.releases.length, 0);
  assert.equal(lab.pending.size, 0);
  assert.deepEqual(lab.cues, cues, "destroy cancels future spin and lock cues");
});

test("destroy during choice clears the clock, active drag ghost and window listeners", (t) => {
  const lab = setup(t);
  ready(lab);
  const cues = [...lab.cues];
  event(lab.common, "pointerdown", { pointerId: 1, clientX: 0, clientY: 0 });
  event(lab.win, "pointermove", { pointerId: 1, clientX: 100, clientY: 100 });
  assert.ok(lab.body.querySelector(".dl-ghost"));
  lab.view.destroy();
  assert.equal(lab.pending.size, 0);
  assert.equal(lab.body.querySelector(".dl-ghost"), null);
  for (const type of ["pointerup", "pointermove", "pointercancel"]) assert.equal(getEventListeners(lab.win, type).length, 0);
  event(lab.common, "keydown", { key: " " });
  event(lab.common, "click", { detail: 0 });
  event(lab.release, "click");
  lab.advance(60_000);
  assert.equal(lab.releases.length, 0);
  assert.equal(lab.common.querySelector(".lv").textContent, "");
  assert.deepEqual(lab.cues, cues);
});

test("reduced motion reveals immediately and grants the full choice time", (t) => {
  const lab = setup(t, true);
  assert.equal(lab.release.disabled, false);
  assert.ok(lab.cards.every((c) => !c.classList.contains("revealing")));
  lab.cards.forEach((c, i) => assert.equal(c.querySelector(".ic").textContent, getAugment(lab.day.labPool[i]).icon));
  event(lab.common, "keydown", { key: "Enter" });
  assert.equal(lab.common.querySelector(".lv").textContent, "Lv1");
  lab.advance(19_999);
  assert.equal(lab.releases.length, 0);
  lab.advance(1);
  const id = lab.day.labPool[lab.cards.indexOf(lab.common)];
  assert.deepEqual(lab.releases, [new Map([[id, 1]])]);
  assert.equal(lab.pending.size, 0);
  assert.deepEqual(lab.cues, [], "reduced motion skips all spin and lock audio");
  assert.deepEqual(lab.scheduled, [{ kind: "Interval", ms: 250 }]);
});

test("standalone assistive-technology clicks buy the displayed offer", (t) => {
  const lab = setup(t);
  ready(lab);
  event(lab.common, "click", { detail: 0 });
  assert.equal(lab.common.querySelector(".lv").textContent, "Lv1");
  event(lab.common, "click", { detail: 0 });
  assert.equal(lab.common.querySelector(".lv").textContent, "Lv2");
  event(lab.release, "click");
  const id = lab.day.labPool[lab.cards.indexOf(lab.common)];
  assert.deepEqual(lab.releases, [new Map([[id, 2]])]);
});

test("a pointer tap plus its generated click buys exactly once", async (t) => {
  const lab = setup(t);
  ready(lab);
  tap(lab, lab.common);
  assert.equal(lab.common.querySelector(".lv").textContent, "Lv1");
  await Promise.resolve();
  event(lab.common, "click", { detail: 0 });
  assert.equal(lab.common.querySelector(".lv").textContent, "Lv2", "a later independent AT click still works");
});

for (const key of ["Enter", " "]) {
  test(`${key === " " ? "Space" : key} plus a generated click buys exactly once`, async (t) => {
    const lab = setup(t);
    ready(lab);
    event(lab.common, "keydown", { key });
    if (key === "Enter") event(lab.common, "click", { detail: 0 });
    await Promise.resolve();
    event(lab.common, "keyup", { key });
    if (key === " ") event(lab.common, "click", { detail: 0 });
    assert.equal(lab.common.querySelector(".lv").textContent, "Lv1");
    lab.advance(0); // A later user action occurs after the keyup/default-action task.
    event(lab.common, "click", { detail: 0 });
    assert.equal(lab.common.querySelector(".lv").textContent, "Lv2", "keyboard use must not consume the next AT click");
  });
}

test("dragging outside the subject cannot buy via a trailing pointer click", async (t) => {
  const lab = setup(t);
  ready(lab);
  event(lab.common, "pointerdown", { pointerId: 1, clientX: 0, clientY: 0 });
  event(lab.win, "pointermove", { pointerId: 1, clientX: 300, clientY: 300 });
  event(lab.win, "pointerup", { pointerId: 1, clientX: 300, clientY: 300 });
  await Promise.resolve();
  event(lab.common, "click", { detail: 1 });
  assert.equal(lab.common.querySelector(".lv").textContent, "");
  assert.equal(lab.body.querySelector(".dl-ghost"), null);
  event(lab.release, "click");
  assert.deepEqual(lab.releases, [new Map()]);
});

test("a drop onto the subject plus its generated click buys exactly once", async (t) => {
  const lab = setup(t);
  ready(lab);
  event(lab.common, "pointerdown", { pointerId: 1, clientX: 0, clientY: 0 });
  event(lab.win, "pointermove", { pointerId: 1, clientX: 100, clientY: 100 });
  event(lab.win, "pointerup", { pointerId: 1, clientX: 100, clientY: 100 });
  await Promise.resolve();
  event(lab.common, "click", { detail: 1 });
  assert.equal(lab.common.querySelector(".lv").textContent, "Lv1");
});

test("synthetic clicks respect unaffordable offers and the level cap", (t) => {
  const lab = setup(t);
  ready(lab);
  const mythic = lab.cards[lab.day.labPool.findIndex((id) => getAugment(id).tier === "mythic")];
  assert.equal(mythic.getAttribute("aria-disabled"), "true");
  event(mythic, "click", { detail: 0 });
  for (let i = 0; i < 4; i++) event(lab.common, "click", { detail: 0 });
  assert.equal(lab.common.querySelector(".lv").textContent, "Lv3");
  assert.equal(mythic.querySelector(".lv").textContent, "");
  event(lab.release, "click");
  const id = lab.day.labPool[lab.cards.indexOf(lab.common)];
  assert.deepEqual(lab.releases, [new Map([[id, 3]])]);
});

test("destroy clears pending keyboard click suppression and leaves all activation paths inert", (t) => {
  const lab = setup(t);
  ready(lab);
  event(lab.common, "keydown", { key: " " });
  event(lab.common, "keyup", { key: " " });
  lab.view.destroy();
  assert.equal(lab.pending.size, 0);
  event(lab.common, "click", { detail: 0 });
  event(lab.common, "keydown", { key: "Enter" });
  event(lab.common, "keyup", { key: "Enter" });
  lab.advance(60_000);
  assert.equal(lab.common.querySelector(".lv").textContent, "Lv1");
  assert.equal(lab.pending.size, 0);
  assert.equal(lab.releases.length, 0);
});
