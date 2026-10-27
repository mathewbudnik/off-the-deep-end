import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay, rerollOffers } from "../src/daily.js";
import { getAugment } from "../src/augments.js";
import { shopPrice, rerollCost } from "../src/economy.js";
import { createMusic } from "../src/audio.js";
import { showShop } from "../src/ui/shop.js";

// Only the DOM surface used by showShop; native events and deterministic Node timers.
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
}

function event(target, type = "click", props = {}) {
  target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));
}

function setup(t, { reducedMotion = false, coins = 2000, levels = [], tier = 2 } = {}) {
  const music = createMusic(); // Register the existing instance before browser globals install gesture listeners.
  const head = new Element("head"), root = new Element("main");
  let view;
  const previousGlobals = new Map();
  const globals = {
    document: { head, createElement: (tag) => new Element(tag), getElementById: (id) => head.querySelector(`#${id}`) },
    matchMedia: (query) => ({ matches: query === "(prefers-reduced-motion: reduce)" && reducedMotion }),
    requestAnimationFrame: (fn) => setTimeout(() => fn(Date.now()), 1),
    cancelAnimationFrame: (id) => clearTimeout(id),
  };
  for (const [name, value] of Object.entries(globals)) {
    previousGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, value, writable: true });
  }
  t.after(() => {
    view?.destroy();
    for (const [name, previous] of previousGlobals) {
      if (previous) Object.defineProperty(globalThis, name, previous); else delete globalThis[name];
    }
  });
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
  const day = buildDay("2026-10-25"), offers = [...day.shops[tier - 1]];
  const originalDay = structuredClone(day), originalOffers = [...offers];
  const wallet = { coins, earned: coins }, owned = new Map(levels), completions = [];
  t.mock.method(Math, "random", () => { throw new Error("Shop visuals must not consume random draws"); });
  const cues = [];
  // Observe the real module's routing to its existing music instance, without creating audio resources.
  t.mock.method(music, "playReelTick", (progress, locked = false) => {
    cues.push({ at: Date.now(), progress, locked });
  });
  view = showShop(root, { offers, tier, key: day.key, wallet, owned, mythicPreview: day.mythicPreview }, () => {
    completions.push({ coins: wallet.coins, owned: new Map(owned) });
  });
  return {
    root, day, originalDay, offers, originalOffers, wallet, owned, tier, completions, pending, scheduled, cues, view,
    next: root.querySelectorAll("button").at(-1), rr: root.querySelector(".alt"),
    fill: root.querySelector(".dl-bar").querySelector("i"),
    advance: (ms) => t.mock.timers.tick(ms),
    rows: () => root.querySelectorAll(".dl-offer"),
  };
}

function ready(shop) {
  const start = Date.now();
  while (shop.next.disabled && Date.now() - start < 1200) shop.advance(1);
  assert.equal(shop.next.disabled, false, "reveal must finish within 1.2 seconds");
  return Date.now() - start;
}

function assertOffers(shop, ids = shop.offers) {
  shop.rows().slice(0, ids.length).forEach((row, i) => {
    const a = getAugment(ids[i]), level = shop.owned.get(ids[i]) || 0;
    assert.equal(row.querySelector(".nm").textContent, level ? `${a.name}  ·  Lv${level} → Lv${level + 1}` : a.name);
    assert.equal(row.querySelector(".ln").textContent, a.line);
    assert.equal(row.querySelector("button").textContent, level >= 3 ? "Max" : String(shopPrice(ids[i], shop.tier)));
  });
}

test("reel audio ticks once per 70ms interval with rising elapsed progress and a cue for every lock", (t) => {
  const shop = setup(t), start = Date.now();
  assert.deepEqual(shop.scheduled, [
    { kind: "Interval", ms: 70 },
    { kind: "Timeout", ms: 300 },
    { kind: "Timeout", ms: 750 },
    { kind: "Timeout", ms: 1200 },
  ], "audio reuses the existing reel interval and lock timeouts");
  shop.advance(69);
  assert.deepEqual(shop.cues, []);
  shop.advance(1);
  assert.deepEqual(shop.cues, [{ at: start + 70, progress: 70 / 1200, locked: false }]);
  ready(shop);
  assert.equal(Date.now() - start, 1200);
  const ticks = shop.cues.filter((cue) => !cue.locked);
  assert.deepEqual(ticks.map((cue) => cue.at - start), Array.from({ length: 17 }, (_, i) => 70 * (i + 1)));
  const locks = shop.cues.filter((cue) => cue.locked);
  assert.deepEqual(locks.map((cue) => cue.at - start), [300, 750, 1200]);
  assert.equal(locks.at(-1).progress, 1);
  for (const [i, cue] of shop.cues.entries()) {
    assert.equal(cue.progress, (cue.at - start) / 1200);
    assert.ok(cue.progress >= 0 && cue.progress <= 1);
    if (i) assert.ok(cue.progress > shop.cues[i - 1].progress);
  }
  assert.deepEqual(shop.scheduled.filter(({ kind }) => kind === "Interval").map(({ ms }) => ms), [70]);
  assert.equal(shop.pending.size, 1, "only the choice clock RAF remains");
  assert.deepEqual(shop.day, shop.originalDay);
});

test("reel cue progress clamps clock jumps to zero and one", (t) => {
  const shop = setup(t), start = Date.now();
  const now = t.mock.method(Date, "now", () => start - 100);
  shop.advance(70);
  now.mock.mockImplementation(() => start + 5000);
  shop.advance(70);
  assert.deepEqual(shop.cues.map(({ progress, locked }) => ({ progress, locked })), [
    { progress: 0, locked: false }, { progress: 1, locked: false },
  ]);
});

test("entry cycles only icons while seeded offers, descriptions and prices stay fixed", (t) => {
  const shop = setup(t), rows = shop.rows();
  const icons = rows.map((row) => row.querySelector(".ic").textContent);
  assertOffers(shop);
  assert.equal(shop.fill.style.width, "100%");
  shop.advance(140);
  assert.notDeepEqual(rows.map((row) => row.querySelector(".ic").textContent), icons);
  assertOffers(shop);
  assert.ok(ready(shop) > 0);
  assertOffers(shop);
  shop.rows().forEach((row, i) => {
    assert.equal(row.querySelector(".ic").textContent, getAugment(shop.offers[i]).icon);
    assert.equal(row.querySelector(".ic").getAttribute("aria-hidden"), "true");
  });
  assert.deepEqual(shop.day, shop.originalDay);
  assert.deepEqual(shop.offers, shop.originalOffers);
});

test("locks follow rarity rather than row order, including the mythic preview", (t) => {
  const shop = setup(t, { coins: 200, tier: 3 }), rows = shop.rows(), locked = new Map();
  assert.equal(rows.length, 4);
  for (let elapsed = 0; elapsed < 1200; elapsed += 10) {
    shop.advance(10);
    rows.forEach((row, i) => {
      if (!row.classList.contains("revealing") && !locked.has(row)) {
        const id = [...shop.offers, shop.day.mythicPreview][i];
        locked.set(row, { tier: getAugment(id).tier, at: Date.now(), id });
      }
      if (locked.has(row)) assert.equal(row.querySelector(".ic").textContent, getAugment(locked.get(row).id).icon);
    });
    assert.deepEqual(shop.cues.filter((cue) => cue.locked).map((cue) => cue.at),
      [...locked.values()].map((lock) => lock.at), "each rarity lock, including the preview, emits its own cue");
  }
  assert.deepEqual([...locked.values()].map((x) => x.tier), ["common", "rare", "prismatic", "mythic"]);
  assert.equal(new Set([...locked.values()].map((x) => x.at)).size, 4);
  assert.equal(shop.rows().at(-1).querySelector("button").disabled, true);
});

test("buy, reroll and continue stay blocked until every row has locked", (t) => {
  const shop = setup(t), before = shop.wallet.coins;
  assert.ok(shop.root.querySelectorAll("button").every((b) => b.disabled));
  shop.advance(600);
  for (const b of shop.root.querySelectorAll("button")) event(b); // Bypass native disabled guards deliberately.
  assert.equal(shop.wallet.coins, before);
  assert.equal(shop.owned.size, 0);
  assert.equal(shop.completions.length, 0);
  assertOffers(shop);
  ready(shop);
  event(shop.next);
  assert.equal(shop.completions.length, 1);
  assert.equal(shop.pending.size, 0);
});

test("the full eight-second decision clock starts after the entry reveal", (t) => {
  const shop = setup(t);
  assert.ok(ready(shop) > 0);
  assert.equal(shop.fill.style.width, "100%");
  const cues = [...shop.cues];
  shop.advance(5000);
  assert.equal(shop.fill.style.width, "37.5%");
  assert.equal(shop.root.querySelector(".dl-bar").classList.contains("low"), true);
  shop.advance(2999);
  assert.equal(shop.completions.length, 0);
  shop.advance(1);
  assert.equal(shop.completions.length, 1);
  assert.equal(shop.root.children.length, 0);
  assert.equal(shop.pending.size, 0);
  assert.deepEqual(shop.cues, cues, "the choice clock and auto-continue emit no reel cues");
});

test("purchases and seeded rerolls neither replay the reveal nor extend the deadline", (t) => {
  const shop = setup(t);
  ready(shop);
  const cues = [...shop.cues];
  shop.advance(2000);
  const buy = shop.rows()[0].querySelector("button"), id = shop.offers[0];
  event(buy, "click", { detail: 0 }); // Native keyboard / assistive-technology activation.
  assert.deepEqual(shop.owned, new Map([[id, 1]]));
  let spent = shopPrice(id, shop.tier);
  assert.equal(shop.wallet.coins, 2000 - spent);
  assertOffers(shop);
  shop.advance(2000);
  for (let n = 1; n <= 2; n++) {
    event(shop.rr);
    spent += rerollCost(shop.tier);
    const ids = rerollOffers(shop.day.key, shop.tier, n);
    assertOffers(shop, ids);
    shop.rows().forEach((row, i) => assert.equal(row.querySelector(".ic").textContent, getAugment(ids[i]).icon));
    assert.equal(shop.next.disabled, false);
    assert.ok(shop.rows().every((row) => !row.classList.contains("revealing")));
    assert.equal(shop.pending.size, 1, "only the original countdown RAF remains");
    const level = shop.owned.get(ids[0]) || 0;
    event(shop.rows()[0].querySelector("button"));
    spent += shopPrice(ids[0], shop.tier);
    assert.equal(shop.owned.get(ids[0]), level + 1);
  }
  assert.equal(shop.wallet.coins, 2000 - spent);
  assert.equal(shop.wallet.earned, 2000);
  assert.equal(shop.fill.style.width, "50%");
  assert.deepEqual(shop.cues, cues, "purchases and seeded rerolls must not replay reel audio");
  shop.advance(3999);
  assert.equal(shop.completions.length, 0);
  shop.advance(1);
  assert.equal(shop.completions.length, 1);
  assert.equal(shop.pending.size, 0);
  assert.deepEqual(shop.offers, shop.originalOffers);
  assert.deepEqual(shop.cues, cues);
});

test("native buttons use only click activation and continue calls back once", (t) => {
  const shop = setup(t);
  ready(shop);
  const cues = [...shop.cues];
  const buy = shop.rows()[0].querySelector("button");
  for (const b of shop.root.querySelectorAll("button")) {
    assert.equal(b.tagName, "button");
    assert.equal(b.getAttribute("role"), null);
  }
  for (const key of ["Enter", " "]) {
    event(buy, "keydown", { key });
    event(buy, "keyup", { key });
  }
  assert.equal(shop.owned.size, 0, "the browser supplies native keyboard clicks");
  event(buy, "click", { detail: 0 });
  assert.equal(shop.owned.get(shop.offers[0]), 1);
  event(shop.next, "click", { detail: 0 });
  event(shop.next);
  event(buy);
  event(shop.rr);
  shop.advance(60_000);
  assert.equal(shop.owned.get(shop.offers[0]), 1);
  assert.equal(shop.completions.length, 1);
  assert.equal(shop.pending.size, 0);
  assert.deepEqual(shop.cues, cues, "continue and detached controls emit no further cues");
});

for (const phase of ["reveal", "decision"]) {
  test(`destroy during ${phase} cancels every timer/RAF and leaves detached controls inert`, (t) => {
    const shop = setup(t);
    if (phase === "decision") ready(shop); else shop.advance(500);
    assert.ok(shop.cues.some((cue) => !cue.locked));
    assert.ok(shop.cues.some((cue) => cue.locked));
    const cues = [...shop.cues];
    const controls = shop.root.querySelectorAll("button"), coins = shop.wallet.coins;
    assert.ok(shop.pending.size > 0);
    shop.view.destroy();
    assert.equal(shop.pending.size, 0);
    assert.equal(shop.root.children.length, 0);
    controls.forEach((b) => event(b));
    shop.advance(60_000);
    shop.view.destroy();
    assert.equal(shop.wallet.coins, coins);
    assert.equal(shop.owned.size, 0);
    assert.equal(shop.completions.length, 0);
    assert.equal(shop.pending.size, 0);
    assert.deepEqual(shop.cues, cues, "destroy cancels future spin and lock cues");
  });
}

test("reduced motion skips the reel and keeps the full eight-second decision window", (t) => {
  const shop = setup(t, { reducedMotion: true });
  assert.equal(ready(shop), 0);
  assert.equal(shop.pending.size, 1, "only the countdown RAF is scheduled");
  shop.rows().forEach((row, i) => {
    assert.equal(row.classList.contains("revealing"), false);
    assert.equal(row.querySelector(".ic").textContent, getAugment(shop.offers[i]).icon);
  });
  event(shop.rows()[0].querySelector("button"));
  assert.equal(shop.owned.get(shop.offers[0]), 1);
  shop.advance(7999);
  assert.equal(shop.completions.length, 0);
  shop.advance(1);
  assert.equal(shop.completions.length, 1);
  event(shop.next);
  assert.equal(shop.completions.length, 1);
  assert.equal(shop.pending.size, 0);
  assert.deepEqual(shop.cues, [], "reduced motion skips all spin and lock audio");
  assert.ok(shop.scheduled.every(({ kind, ms }) => kind === "Timeout" && ms === 1), "only countdown RAFs are scheduled");
});

test("disabled preview, capped and unaffordable offers stay inert after reveal", (t) => {
  const shop = setup(t, { coins: 120, levels: [["daisy-zapper", 3]] });
  ready(shop);
  assert.ok(shop.rows().every((row) => row.querySelector("button").disabled));
  for (const row of shop.rows()) event(row.querySelector("button"));
  assert.equal(shop.wallet.coins, 120);
  assert.deepEqual(shop.owned, new Map([["daisy-zapper", 3]]));
});
