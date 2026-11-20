import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// A small DOM: enough for the lab scenes, the result sheet and the board page to build.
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
    querySelector() { return null; } scrollIntoView() { this.scrolled = true; }
    get classList() { const self = this; return { add: (c) => { self.className += " " + c; }, toggle() {}, contains: (c) => self.className.split(" ").includes(c) }; }
  }
  globalThis.document = { head: new El("head"), body: new El("body"), getElementById: () => null, createElement: (x) => new El(x), createElementNS: (_n, x) => new El(x) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const all = (el) => [el, ...el.children.flatMap((c) => all(c))];
  return { El, all };
}
const settle = () => new Promise((r) => setImmediate(r));
const loss = { key: "2026-01-01", dive: 3, build: ["daisy-zapper"], tierReached: 4, cleared: false, layersBroken: 0, path: [], stats: { kills: 40, time: 90, weapon: "dart" } };

test("the autopsy has a BOARD button and a tappable placing when the board is on", async (t) => {
  const { El, all } = fakeDom(t);
  const { showResult } = await import("../src/ui/result.js");
  let opened = 0;
  const root = new El("div");
  const view = showResult(root, loss, { reveal: false, onBoard: () => opened++, rankLine: Promise.resolve({ text: "Top 30% today · #412 of 1,380 so far", top: "", guest: false }) });
  await settle();
  const btn = all(root).find((e) => e.tagName === "button" && e.text === "BOARD");
  assert.ok(btn, "a BOARD button by TRANSMIT");
  btn.listeners.click();
  const rank = all(root).find((e) => e.className === "rp-rankbtn");
  assert.ok(rank && /#412/.test(rank.text), "the placing line is a button");
  rank.listeners.click();
  assert.equal(opened, 2);
  view.destroy();
  const off = new El("div");
  showResult(off, loss, { reveal: false }).destroy();
  assert.ok(!all(off).some((e) => e.text === "BOARD"), "no board, no button");
});

test("after the dive the home monitor opens the board and shows today's top three", async (t) => {
  const { El, all } = fakeDom(t);
  const { showHome, homeModel, topRow } = await import("../src/ui/home.js");
  const model = homeModel({ todayKey: "2026-01-02", history: [{ key: "2026-01-02", tierReached: 3, cleared: false }], profile: { subject: "0427" }, now: new Date(Date.UTC(2026, 0, 2, 12)) });
  assert.equal(model.after, true);
  const calls = [];
  const root = new El("div");
  const rows = [{ position: 1, username: "Ace", tier: 9 }, { position: 2, username: "maraschino", tier: 6 }, { position: 3, username: "kit", tier: 5 }];
  const home = showHome(root, model, { onBoard: () => calls.push("board"), onStats: () => calls.push("stats"), boardTop: Promise.resolve(rows) });
  await settle();
  const monitor = all(root).find((e) => /^Daily board: today's divers/.test(e.attrs["aria-label"] ?? ""));
  assert.ok(monitor, "the monitor is the board's door");
  monitor.listeners.click();
  const plate = all(root).find((e) => e.attrs["aria-label"] === "Daily board");
  assert.ok(plate, "the BOARD plate replaces the underlined link");
  assert.ok(all(root).some((e) => e.text === "1 Ace 6+3") && all(root).some((e) => e.text === "2 marasch 6/6"), "the top three on the CRT");
  assert.deepEqual(calls, ["board"]);
  home.destroy();
  const plain = new El("div");
  showHome(plain, model, { onStats: () => calls.push("stats") }).destroy();
  all(plain).find((e) => /^Stats/.test(e.attrs["aria-label"] ?? "")).listeners.click();
  assert.deepEqual(calls, ["board", "stats"], "with the board off the monitor still opens stats");
  assert.equal(topRow({ position: 12, username: "x", tier: 4 }), "12 x 4/6");
});

test("the board lands on your row when it is in the list, and pins it when it is not", async (t) => {
  const { El, all } = fakeDom(t);
  const { showBoard } = await import("../src/ui/board.js");
  const row = (position, username, tier) => ({ position, username, tier, killed: false, timeAlive: 100 });
  const root = new El("div");
  let records = 0;
  const v = showBoard(root, { rows: [row(1, "Ace", 6), row(2, "Mat", 5)], mine: row(2, "Mat", 5), onStats: () => records++ });
  const flash = all(root).filter((e) => e.className.includes("bd-flash"));
  assert.equal(flash.length, 1);
  assert.ok(flash[0].scrolled, "scrolled to your row");
  assert.ok(!all(root).some((e) => e.className === "bd-row bd-plate mine"), "not pinned twice");
  v.set({ rows: [row(1, "Ace", 6)], mine: row(412, "Mat", 4) });
  assert.ok(all(root).some((e) => e.className === "bd-row bd-plate mine"), "pinned under the list");
  all(root).find((e) => e.text === "My records").listeners.click();
  assert.equal(records, 1);
});

test("main.js gives the autopsy and home the board door only with a client", () => {
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /onBoard: client \? openBoardPage : null/);
  assert.match(src, /onBoard: client \? openBoardPage : undefined/);
  assert.match(src, /boardTop: client && model\.after/);
});

test("the debrief dives today again (unranked) in one tap, and says nothing without it", async (t) => {
  const { El, all } = fakeDom(t);
  const { showResult } = await import("../src/ui/result.js");
  let dives = 0;
  const root = new El("div");
  const view = showResult(root, loss, { reveal: false, streakDays: 1, onPractice: () => dives++ });
  const btn = all(root).find((e) => e.className === "rp-practice");
  assert.ok(btn && btn.tagName === "button", "a practice button under the countdown");
  assert.match(btn.text, /^dive today again · unranked/, "today's seed again (viral loop V2)");
  assert.ok(!/[!]|tip/i.test(btn.text), "the lab's voice");
  btn.listeners.click();
  assert.equal(dives, 1);
  view.destroy();
  const again = new El("div");
  showResult(again, { ...loss, practice: true }, { reveal: false, onPractice: () => {} });
  assert.match(all(again).find((e) => e.className === "rp-practice").text, /^dive again/);
  const off = new El("div");
  showResult(off, loss, { reveal: false }).destroy();
  assert.ok(!all(off).some((e) => e.className === "rp-practice"));
});

test("the debrief offers to watch your dive and the run you were sent (viral loop V3), and neither without them", async (t) => {
  const { El, all } = fakeDom(t);
  const { showResult } = await import("../src/ui/result.js");
  const went = [];
  const root = new El("div");
  showResult(root, loss, { reveal: false, onWatch: () => went.push("mine"), onWatchSent: () => went.push("sent") });
  const btns = all(root).filter((e) => e.className === "rp-watch");
  assert.deepEqual(btns.map((b) => b.text), ["watch the run you were sent ›", "watch your dive ›"], "the friend's run first");
  for (const b of btns) b.listeners.click();
  assert.deepEqual(went, ["sent", "mine"]);
  const off = new El("div");
  showResult(off, loss, { reveal: false });
  assert.ok(!all(off).some((e) => e.className === "rp-watch"));
});

// Mathew 2026-11-20: what's new is a tag on home, never a pop-up; the bulletin scrolls on a phone (dl-scroll opts it into touch scrolling).
test("home has a what's new tag, stamped NEW while an update is unread; the bulletin scrolls", async (t) => {
  const { El, all } = fakeDom(t);
  const { showHome, homeModel } = await import("../src/ui/home.js");
  const { showWhatsNew } = await import("../src/ui/whats-new.js");
  const model = homeModel({ todayKey: "2026-01-02", history: [], profile: { subject: "0427" }, now: new Date(Date.UTC(2026, 0, 2, 12)) });
  let opened = 0;
  const root = new El("div");
  showHome(root, { ...model, notesUnread: true }, { onWhatsNew: () => opened++ }).destroy();
  const tag = all(root).find((e) => /^What's new/.test(e.attrs["aria-label"] ?? ""));
  assert.ok(tag, "a what's new button");
  tag.listeners.click();
  assert.equal(opened, 1);
  assert.ok(all(root).some((e) => e.text === "NEW"));
  const read = new El("div");
  showHome(read, { ...model, notesUnread: false }, { onWhatsNew: () => {} }).destroy();
  assert.ok(!all(read).some((e) => e.text === "NEW"), "no stamp once read");
  const sheetRoot = new El("div");
  showWhatsNew(sheetRoot, [{ id: 1, date: "1 JAN", title: "t", lines: ["a", "b"] }]).destroy();
  assert.ok(all(sheetRoot).some((e) => e.className.split(" ").includes("dl-scroll")), "the bulletin sheet opts into touch scrolling");
});

test("main.js never opens what's new by itself", () => {
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /maybeWhatsNew/);
  assert.match(src, /onWhatsNew: openNotesFromHome/);
});
