import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay, DRAFT_BRANCHES } from "../src/daily.js";
import { counterIds } from "../src/offers.js";
import { getAugment, AUGMENTS } from "../src/augments.js";
import { AUGMENT_COPY } from "../src/ui/augment-copy.js";
import { createMusic } from "../src/audio.js";
import { TERMINAL_CSS, showReel, DRAFT_LABELS, DRAFT_LOCK_MS, REEL_TICK_MS, PULSE_MS, AUTO_MS, LONG_PRESS_MS, PICK_MS, DR_V_NOTES, drVNote } from "../src/ui/lab.js";
import { ELEMENT_COLOUR } from "../src/render/palette.js";
import { AUGMENT_ELEMENT_MAP } from "../src/elements.js";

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

function setup(t, reducedMotion = false, custom = {}) {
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
  const originalDay = structuredClone(day), releases = [];
  t.mock.method(Math, "random", () => { throw new Error("Lab visuals must not consume random draws"); });
  const root = new Element("main");
  body.appendChild(root);
  const cues = [];
  // Observe the real module's routing to its existing music instance, without creating audio resources.
  t.mock.method(music, "playReelTick", (progress, locked = false) => cues.push({ at: Date.now(), kind: locked ? "tick-lock" : "tick", progress }));
  t.mock.method(music, "playReelLock", (index) => cues.push({ at: Date.now(), kind: "lock", index }));
  const offers = custom.offers ?? day.draft;
  const view = showReel(root, { offers, owned: custom.owned ?? new Map(), title: custom.title ?? "Pick your starter", labels: "labels" in custom ? custom.labels : DRAFT_LABELS, autoPick: custom.autoPick, dayKey: custom.dayKey, reroll: custom.reroll, holdMs: custom.holdMs }, (id) => releases.push(id));
  t.after(() => view.destroy());
  return {
    root, cards: root.querySelectorAll(".dl-card"), offers, day, originalDay, releases, pending, scheduled, cues, view,
    advance: (ms) => t.mock.timers.tick(ms),
  };
}

const ready = (lab) => lab.advance(DRAFT_LOCK_MS.at(-1));

test("the draft shows exactly three cards: day.draft in branch order with labels, names and lines", (t) => {
  const lab = setup(t);
  assert.equal(lab.cards.length, 3);
  lab.cards.forEach((card, i) => {
    const a = getAugment(lab.day.draft[i]);
    assert.ok(DRAFT_BRANCHES[i].includes(a.id) || (i === 0 && counterIds(lab.day.key, 0).has(a.id)));
    assert.equal(card.querySelector(".br").textContent, DRAFT_LABELS[i]);
    assert.equal(card.querySelector(".nm").textContent, a.name);
    assert.equal(card.querySelector(".ln"), null, "no paragraph on the card");
    assert.equal(card.getAttribute("role"), "button");
    assert.equal(card.tabIndex, 0);
  });
  assert.equal(lab.root.querySelector("button"), null, "no release button: tapping a card is the start");
  assert.equal(lab.root.querySelector(".dl-time"), null, "no countdown clock");
  assert.deepEqual(lab.scheduled, [{ kind: "Interval", ms: REEL_TICK_MS }, ...DRAFT_LOCK_MS.map((ms) => ({ kind: "Timeout", ms }))]);
});

test("reel ticks rise in pitch every interval and cards lock left to right with sequential chimes", (t) => {
  const lab = setup(t), start = Date.now();
  const icons = lab.cards.map((c) => c.querySelector(".ic").textContent);
  for (let ms = 0; ms < REEL_TICK_MS * 2; ms += 10) lab.advance(10); // small steps: the mock clock jumps to the end of a tick before firing
  assert.notDeepEqual(lab.cards.map((c) => c.querySelector(".ic").textContent), icons, "icons spin");
  const lockedAt = [];
  for (let ms = REEL_TICK_MS * 2; ms < DRAFT_LOCK_MS.at(-1); ms += 10) {
    lab.advance(10);
    lab.cards.forEach((c, i) => { if (!c.classList.contains("revealing") && lockedAt[i] === undefined) lockedAt[i] = Date.now() - start; });
  }
  assert.deepEqual(lockedAt, DRAFT_LOCK_MS);
  lab.cards.forEach((c, i) => {
    assert.ok(c.classList.contains("lock"));
    assert.equal(c.querySelector(".ic").textContent, getAugment(lab.day.draft[i]).icon);
  });
  const ticks = lab.cues.filter((c) => c.kind === "tick");
  assert.ok(ticks.length >= 10);
  ticks.forEach((c, i) => {
    assert.equal(c.at - start, REEL_TICK_MS * (i + 1));
    assert.ok(c.progress > 0 && c.progress <= 1);
    if (i) assert.ok(c.progress > ticks[i - 1].progress, "pitch keeps rising");
  });
  const locks = lab.cues.filter((c) => c.kind === "lock");
  assert.deepEqual(locks.map((c) => [c.at - start, c.index]), DRAFT_LOCK_MS.map((ms, i) => [ms, i]));
  assert.equal(lab.cues.filter((c) => c.kind === "tick-lock").length, 0, "locks use playReelLock, not the tick lock blip");
  assert.equal(lab.pending.size, 2, "only the pulse and auto-pick timers remain once the last card locks");
  const n = lab.cues.length;
  lab.advance(5000);
  assert.equal(lab.cues.length, n, "no cues after the reveal");
  assert.deepEqual(lab.day, lab.originalDay);
});

test("taps and keys are ignored until every card has locked", (t) => {
  const lab = setup(t);
  lab.advance(DRAFT_LOCK_MS[1]); // two cards locked, the third still spinning
  for (const c of lab.cards) {
    assert.equal(c.getAttribute("aria-disabled"), "true");
    event(c, "click", { detail: 1 });
    event(c, "keydown", { key: "Enter" });
  }
  assert.equal(lab.releases.length, 0);
  ready(lab);
  for (const c of lab.cards) assert.equal(c.getAttribute("aria-disabled"), "false");
});

for (const [name, act] of [
  ["a tap", (c) => event(c, "click", { detail: 1 })],
  ["an assistive-technology click", (c) => event(c, "click", { detail: 0 })],
  ["Enter", (c) => event(c, "keydown", { key: "Enter" })],
  ["Space", (c) => event(c, "keydown", { key: " " })],
]) {
  test(`${name} on a locked card stamps it, then equips it at level 1 after PICK_MS, exactly once`, (t) => {
    const lab = setup(t);
    ready(lab);
    const card = lab.cards[2];
    act(card);
    assert.deepEqual(lab.releases, [], "the stamp lands first");
    act(card);
    event(lab.cards[0], "click", { detail: 1 });
    lab.advance(PICK_MS - 1);
    assert.deepEqual(lab.releases, []);
    lab.advance(1);
    assert.deepEqual(lab.releases, [lab.day.draft[2]]);
    assert.equal(lab.root.children.length, 0, "the draft screen is gone");
    assert.equal(lab.pending.size, 0, "picking cancels the auto-pick");
  });
}

test("Enter and Space suppress their default action; other keys do nothing", (t) => {
  const lab = setup(t);
  ready(lab);
  assert.equal(event(lab.cards[0], "keydown", { key: "ArrowRight" }).defaultPrevented, false);
  assert.equal(lab.releases.length, 0);
  assert.equal(event(lab.cards[0], "keydown", { key: " " }).defaultPrevented, true);
});

test("destroy during the reveal cancels every timer and leaves the cards inert", (t) => {
  const lab = setup(t);
  lab.advance(DRAFT_LOCK_MS[0]);
  assert.ok(lab.cues.some((c) => c.kind === "lock"));
  const cues = [...lab.cues];
  lab.view.destroy();
  assert.equal(lab.root.children.length, 0);
  assert.equal(lab.pending.size, 0);
  lab.advance(60_000);
  for (const c of lab.cards) event(c, "click", { detail: 1 });
  lab.view.destroy();
  assert.equal(lab.releases.length, 0);
  assert.deepEqual(lab.cues, cues, "destroy cancels future spin and lock cues");
});

test("reduced motion shows the locked cards at once, silently, with only the pulse and auto-pick scheduled", (t) => {
  const lab = setup(t, true);
  assert.ok(lab.cards.every((c) => !c.classList.contains("revealing") && c.getAttribute("aria-disabled") === "false"));
  lab.cards.forEach((c, i) => assert.equal(c.querySelector(".ic").textContent, getAugment(lab.day.draft[i]).icon));
  assert.deepEqual(lab.scheduled, [{ kind: "Timeout", ms: PULSE_MS }, { kind: "Timeout", ms: AUTO_MS }]);
  event(lab.cards[1], "click", { detail: 1 });
  assert.deepEqual(lab.releases, [lab.day.draft[1]]);
  assert.deepEqual(lab.cues, []);
});

test("showReel renders 3 cards with name and element pip, no price text", (t) => {
  const lab = setup(t, false, { offers: ["smoldering-spit", "daisy-zapper", "rage-juice"], labels: null });
  ready(lab);
  assert.equal(lab.cards.length, 3);
  assert.equal(lab.cards[0].querySelector(".nm").textContent, getAugment("smoldering-spit").name);
  assert.equal(lab.cards[0].querySelector(".pip").style.background, ELEMENT_COLOUR.plasma);
  assert.equal(lab.cards[1].querySelector(".pip").style.background, ELEMENT_COLOUR.nanites);
  assert.ok(!/\$|gold|coin|price|\d:\d\d/i.test(lab.root.textContent), lab.root.textContent);
});

test("no element pip for kinetic", (t) => {
  assert.equal(AUGMENT_ELEMENT_MAP["rage-juice"] ?? "kinetic", "kinetic");
  const lab = setup(t, false, { offers: ["rage-juice", "smoldering-spit", "daisy-zapper"] });
  ready(lab);
  assert.equal(lab.cards[0].querySelector(".pip"), null);
  assert.ok(lab.cards[1].querySelector(".pip"));
});

test("owned card shows Lv1→Lv2 in its effect line", (t) => {
  const lab = setup(t, false, { owned: new Map([["smoldering-spit", 1]]), offers: ["smoldering-spit", "daisy-zapper", "rage-juice"] });
  ready(lab);
  assert.match(lab.cards[0].querySelector(".line").textContent, /Lv1→Lv2/);
  assert.doesNotMatch(lab.cards[1].querySelector(".line").textContent, /Lv\d/);
});

test("every card shows one effect line and an element tag, and no combo row", (t) => {
  const lab = setup(t, false, {
    owned: new Map([["skid-marks", 1], ["rage-juice", 2]]),
    offers: ["beefcake-gland", "smoldering-spit", "daisy-zapper"], labels: null,
  });
  ready(lab);
  for (const c of lab.cards) assert.equal(c.querySelectorAll(".line").length, 1);
  assert.equal(lab.cards[0].querySelector(".line").textContent, "A bubble blocks one hit of any size, then regrows after 7s");
  assert.equal(lab.cards[1].querySelector(".tag").textContent, "Plasma");
  assert.equal(lab.cards[0].querySelector(".tag"), null, "kinetic has no tag");
  for (const c of lab.cards) { assert.equal(c.querySelector(".combo"), null); assert.ok(!c.classList.contains("comboing")); }
});

test("the build strip lists every owned augment with its level", (t) => {
  const owned = new Map([["skid-marks", 1], ["rage-juice", 2], ["daisy-zapper", 3]]);
  const lab = setup(t, false, { owned, offers: ["fizzy-legs", "smoldering-spit", "needle-nose"] });
  ready(lab);
  const items = lab.root.querySelectorAll(".sitem");
  assert.deepEqual(items.map((i) => i.querySelector(".sl").textContent), ["Lv1", "Lv2", "Lv3"]);
});

test("a long press tip shows the real rule at every level, the owned level marked, then the flavor", async (t) => {
  const { effectLine } = await import("../src/ui/augment-copy.js");
  const lab = setup(t, false, { owned: new Map([["rage-juice", 2]]), offers: ["rage-juice", "smoldering-spit", "daisy-zapper"] });
  ready(lab);
  event(lab.cards[0], "pointerdown", {});
  lab.advance(450);
  assert.equal(lab.root.querySelector(".dl-tip").textContent, [
    `Lv1: ${effectLine("rage-juice", 1)}`,
    `Lv2 (yours): ${effectLine("rage-juice", 2)}`,
    `Lv3: ${effectLine("rage-juice", 3)}`,
    AUGMENT_COPY["rage-juice"].flavor,
  ].join("\n"));
});

test("pulses the middle card at 5 s and auto-picks it at 8 s after the last lock", (t) => {
  const lab = setup(t);
  ready(lab);
  lab.advance(PULSE_MS - 10);
  assert.ok(!lab.cards[1].classList.contains("pulse"));
  lab.advance(10);
  assert.ok(lab.cards[1].classList.contains("pulse"));
  lab.advance(AUTO_MS - PULSE_MS - 10);
  assert.equal(lab.releases.length, 0);
  lab.advance(10);
  assert.equal(lab.releases.length, 0, "the auto-pick is stamped like a tap");
  lab.advance(PICK_MS);
  assert.deepEqual(lab.releases, [lab.day.draft[1]]);
  lab.advance(60_000);
  assert.equal(lab.releases.length, 1);
});

test("a long press shows the inspection tooltip and does not pick", (t) => {
  const lab = setup(t);
  ready(lab);
  event(lab.cards[0], "pointerdown", {});
  assert.equal(lab.root.querySelector(".dl-tip"), null);
  lab.advance(450);
  assert.ok(lab.root.querySelector(".dl-tip").textContent.length > 0);
  event(lab.cards[0], "pointerup", {});
  event(lab.cards[0], "click", { detail: 1 });
  assert.equal(lab.releases.length, 0, "the click that ends a long press is swallowed");
  assert.equal(lab.root.querySelector(".dl-tip"), null);
});

test("0 offers renders Continue which calls onPick(null)", (t) => {
  const lab = setup(t, false, { offers: [] });
  const btn = lab.root.querySelector("button");
  assert.equal(btn.textContent, "Continue");
  assert.equal(lab.cards.length, 0);
  event(btn, "click", { detail: 1 });
  assert.deepEqual(lab.releases, [null]);
  assert.equal(lab.pending.size, 0);
});

test("cards size to content: grid centres them, no stretch, capped height, lock pop does not scale", () => {
  const rule = (sel) => TERMINAL_CSS.match(new RegExp(`${sel.replace(/[.]/g, "\\.")}\\{([^}]*)\\}`))[1];
  const grid = rule(".dl-draft"), card = rule(".dl-draft .dl-card");
  assert.ok(!/stretch/.test(grid) && /align-items:center/.test(grid));
  assert.ok(/max-height:\d+px/.test(card));
  assert.ok(!/scale\(1\.1\)/.test(TERMINAL_CSS.match(/@keyframes dl-lock\{.*\}\}?/)[0]), "lock pop must not overflow onto the title");
});

test("the auto-pick pauses while the tooltip is open and restarts when it closes", (t) => {
  const lab = setup(t);
  ready(lab);
  lab.advance(3000);
  event(lab.cards[0], "pointerdown", {});
  lab.advance(450);
  lab.advance(AUTO_MS * 2); // tooltip held open far past the auto-pick
  assert.equal(lab.releases.length, 0);
  event(lab.cards[0], "pointerup", {});
  lab.advance(AUTO_MS - 10);
  assert.equal(lab.releases.length, 0, "full countdown restarts");
  lab.advance(10);
  lab.advance(PICK_MS);
  assert.deepEqual(lab.releases, [lab.day.draft[1]]);
});

test("hover opens the tooltip only for a mouse pointer, never for a touch tap", (t) => {
  const lab = setup(t);
  ready(lab);
  event(lab.cards[0], "pointerenter", { pointerType: "touch" });
  assert.equal(lab.root.querySelector(".dl-tip"), null);
  event(lab.cards[0], "pointerenter", { pointerType: "mouse" });
  assert.ok(lab.root.querySelector(".dl-tip"));
  event(lab.cards[0], "pointerleave", { pointerType: "mouse" });
  assert.equal(lab.root.querySelector(".dl-tip"), null);
});

test("the opening draft (autoPick false) pulses but never auto-picks", (t) => {
  const lab = setup(t, false, { autoPick: false });
  ready(lab);
  assert.deepEqual(lab.scheduled.filter((s) => s.kind === "Timeout" && s.ms >= PULSE_MS), [{ kind: "Timeout", ms: PULSE_MS }]);
  lab.advance(AUTO_MS * 3);
  assert.ok(lab.cards[1].classList.contains("pulse"));
  assert.equal(lab.releases.length, 0);
  event(lab.cards[1], "click", { detail: 1 });
  lab.advance(PICK_MS);
  assert.deepEqual(lab.releases, [lab.day.draft[1]]);
});

test("holdMs: a tap cannot choose until holdMs after the reveal; a long-press reads at once", (t) => {
  const lab = setup(t, false, { autoPick: false, holdMs: 1500 });
  ready(lab);
  event(lab.cards[0], "click", { detail: 1 });
  lab.advance(PICK_MS);
  assert.deepEqual(lab.releases, []);
  event(lab.cards[0], "pointerdown", { pointerType: "touch" });
  lab.advance(LONG_PRESS_MS);
  assert.ok(lab.root.querySelector(".dl-tip"));
  event(lab.cards[0], "pointerup", { pointerType: "touch" });
  event(lab.cards[0], "click", { detail: 1 }); // the click that ends a long-press is swallowed
  lab.advance(1500);
  event(lab.cards[1], "click", { detail: 1 });
  lab.advance(PICK_MS);
  assert.deepEqual(lab.releases, [lab.day.draft[1]]);
});

test("other reels still auto-pick the middle card", (t) => {
  const lab = setup(t);
  ready(lab);
  lab.advance(AUTO_MS);
  lab.advance(PICK_MS);
  assert.deepEqual(lab.releases, [lab.day.draft[1]]);
});

test("no card ever carries a counter mark, combo row or combo glow", (t) => {
  assert.doesNotMatch(TERMINAL_CSS, /counter|combo|dl-glow/);
  // Card effects key on rarity alone (common/rare/prismatic/mythic), never on what the build owns: no synergy hints.
  for (const m of TERMINAL_CSS.matchAll(/\.dl-card\.([a-z-]+)/g)) assert.ok(["rare", "prismatic", "mythic", "revealing", "lock", "pulse", "picked", "gone", "tilting"].includes(m[1]), m[1]); // tilting: press state
  const lab = setup(t, false, { owned: new Map([["skid-marks", 1]]), offers: ["fizzy-legs", "smoldering-spit", "daisy-zapper"], labels: null, dayKey: "2026-10-25" });
  lab.advance(DRAFT_LOCK_MS.at(-1));
  for (const c of lab.cards) assert.ok(!c.querySelector(".counter") && !c.querySelector(".combo") && !c.classList.contains("comboing"));
});

test("the lab overlay stacks above the hint toast", () => {
  assert.match(TERMINAL_CSS, /\.dl\{[^}]*z-index:1;/);
  assert.doesNotMatch(TERMINAL_CSS, /\.dl-draft \.lv/);
});

test("a reel with rerolls shows a reroll button that works only after the cards lock, and shows none left", (t) => {
  const rolled = [];
  const lab = setup(t, false, { offers: ["rage-juice", "smoldering-spit", "daisy-zapper"], reroll: { left: 2, onReroll: () => rolled.push(1) } });
  const btn = lab.root.querySelector(".dl-reroll");
  assert.equal(btn.textContent, "REROLL · 2 LEFT");
  event(btn, "click", { detail: 1 });
  assert.equal(rolled.length, 0, "no reroll while the cards spin");
  ready(lab);
  event(btn, "click", { detail: 1 });
  assert.equal(rolled.length, 1);
  assert.equal(lab.releases.length, 0, "a reroll picks nothing");
  assert.equal(lab.root.querySelector(".dl-lab"), null, "the reel closes for the redraw");
});

test("with no rerolls left the button is disabled; pods and drafts show none", (t) => {
  const lab = setup(t, false, { offers: ["rage-juice", "smoldering-spit", "daisy-zapper"], reroll: { left: 0, onReroll: () => assert.fail("no rerolls left") } });
  const btn = lab.root.querySelector(".dl-reroll");
  assert.equal(btn.textContent, "NO REROLLS");
  assert.equal(btn.disabled, true);
});

test("a reel without the reroll option has no reroll button", (t) => {
  const lab = setup(t);
  assert.equal(lab.root.querySelector(".dl-reroll"), null);
});

test("a pick is stamped SPLICED, the other cards slide away, and Dr. V reacts by rarity", (t) => {
  const lab = setup(t, false, { offers: ["rage-juice", "volcano-burp", "daisy-zapper"], labels: null });
  ready(lab);
  event(lab.cards[1], "click", { detail: 1 });
  const [a, b, c] = lab.cards;
  assert.ok(b.classList.contains("picked"));
  assert.equal(b.querySelector(".dl-stamp").textContent, "SPLICED");
  assert.ok(a.classList.contains("gone") && c.classList.contains("gone"));
  assert.ok(!b.classList.contains("gone"));
  const note = lab.root.querySelector(".dl-vnote");
  assert.equal(note.textContent, drVNote("volcano-burp"));
  assert.ok(DR_V_NOTES.prismatic.includes(note.textContent), "a prismatic pick gets a prismatic line");
});

test("Dr. V's note is fixed per item and drawn from its rarity's lines", () => {
  for (const a of AUGMENTS) {
    assert.equal(drVNote(a.id), drVNote(a.id));
    assert.ok(DR_V_NOTES[a.tier].includes(drVNote(a.id)), a.id);
  }
});
