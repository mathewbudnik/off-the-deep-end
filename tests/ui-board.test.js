// Task 15: the rank line, the claim sheet and the board page (DOM stub as in boss-kill.test.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { rankLine, topLine, resultRankLine } from "../src/ui/board.js";

class El { constructor(tag) { this.tagName = tag; this.children = []; this.style = {}; this.className = ""; this.listeners = {}; this.text = ""; this.value = ""; this.disabled = false; this.classList = { toggle() {} };
  this.removed = false; }
  set textContent(v) { this.text = String(v); this.children = []; } get textContent() { return this.text + this.children.map((c) => c.textContent).join(" "); }
  appendChild(c) { this.children.push(c); return c; } append(...cs) { cs.forEach((c) => this.appendChild(c)); }
  replaceChildren(...cs) { this.children = []; this.text = ""; cs.forEach((c) => this.appendChild(c)); }
  remove() { this.removed = true; } setAttribute() {} addEventListener(type, fn) { this.listeners[type] = fn; } focus() {} }
const all = (e) => [e, ...e.children.flatMap(all)];
const withDom = (t) => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  globalThis.document = { head: new El("head"), getElementById: () => null, createElement: (x) => new El(x), createElementNS: (_n, x) => new El(x) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
};
const tick = () => new Promise((r) => setTimeout(r, 0));

test("rankLine: the exact copy for ranked, guest, no rank and a rejected run", () => {
  const rank = { percentile: 18, position: 412, total: 2290 };
  assert.equal(rankLine({ ranked: true, rank }), "Top 18% today · #412 of 2,290 so far");
  assert.equal(rankLine({ ranked: false, rank }), "Would have placed top 18% today. Claim a name to rank tomorrow.");
  assert.equal(rankLine({ ranked: true, rank: null }), "rank unavailable");
  assert.equal(rankLine({ ranked: false, rank: { percentile: null, position: 1, total: 0 } }), "rank unavailable");
  assert.equal(rankLine({ ranked: true, rank: { percentile: null, position: 1, total: 0 } }), "rank unavailable");
  assert.equal(rankLine({ ranked: true, rank, verdict: { status: "rejected", reason: "x" } }), "this run couldn't be verified");
  assert.equal(rankLine({ ranked: true, rank, verdict: { status: "passed" } }), "Top 18% today · #412 of 2,290 so far");
});

test("topLine: #1 name · depth · time", () => {
  assert.equal(topLine({ username: "Mat", tier: 9, timeAlive: 754, killed: true }), "#1 Mat · 6/6 +3 · 12:34");
  assert.equal(topLine(null), "");
});

const result = { key: "2026-11-05", build: [], tierReached: 3, cleared: false, stats: { time: 95 } };

test("resultRankLine: guest and ranked ask the day's rank; a guest also gets the claim button; no board, no call", async () => {
  const calls = [];
  const rank = { percentile: 18, position: 412, total: 2290, top: { username: "Mat", tier: 6, timeAlive: 300, killed: true } };
  const mk = (account, verdict = null) => ({ account: () => account, rank: async (...a) => { calls.push(a); return rank; }, verdict: () => verdict });
  const g = await resultRankLine(mk(null), result, null);
  assert.deepEqual(calls[0][1], [3, 0, 95]);
  assert.equal(calls[0][0], "2026-11-05");
  assert.match(g.text, /^Would have placed top 18%/);
  assert.equal(g.guest, true);
  assert.equal(g.top, "#1 Mat · 6/6 · 5:00");
  const r = await resultRankLine(mk({ id: "a", username: "Z" }), result, "run1");
  assert.equal(r.text, "Top 18% today · #412 of 2,290 so far");
  assert.equal(r.guest, false);
  assert.equal((await resultRankLine(mk({ id: "a", username: "Z" }, { status: "rejected" }), result, "run1")).text, "this run couldn't be verified");
  assert.equal(await resultRankLine(mk({ id: "a", username: "Z" }), result, null), null, "an account whose run was never ranked gets no line");
  calls.length = 0;
  assert.equal(await resultRankLine(null, result, null), null);
  assert.equal(calls.length, 0);
});

test("the result's close step holds the rank line once it arrives, and a guest's claim button opens the sheet", async (t) => {
  withDom(t);
  const { showResult } = await import("../src/ui/result.js");
  const root = new El("main");
  let claimed = 0;
  const v = showResult(root, result, { reveal: false, rankLine: Promise.resolve({ text: "Would have placed top 18% today. Claim a name to rank tomorrow.", top: "#1 Mat · 6/6 · 5:00", guest: true }), onClaim: (done) => { claimed++; done(); } });
  const close = all(root).find((e) => e.step === "close");
  assert.ok(!close.textContent.includes("Would have placed"), "empty placeholder first");
  await tick();
  assert.match(close.textContent, /Would have placed top 18% today/);
  assert.match(close.textContent, /#1 Mat · 6\/6 · 5:00/);
  const btn = all(close).find((e) => e.tagName === "button" && e.text === "Claim a name");
  btn.listeners.click();
  assert.equal(claimed, 1);
  assert.ok(btn.removed, "done() takes the button away");
  v.destroy();
});

test("a rank line that never arrives or fails leaves the close step as today", async (t) => {
  withDom(t);
  const { showResult } = await import("../src/ui/result.js");
  const root = new El("main");
  const v = showResult(root, result, { reveal: false, rankLine: Promise.reject(new Error("x")) });
  await tick();
  const close = all(root).find((e) => e.step === "close");
  assert.ok(!/placed|Top|unavailable/.test(close.textContent));
  const root2 = new El("main");
  showResult(root2, result, { reveal: false });
  assert.equal(all(root2).find((e) => e.step === "close").children.filter((c) => c.className === "rp-rank").length, 0, "no board: no placeholder");
  v.destroy();
});

test("the board shows seeded rows and the pinned own row; search lists names and a tap shows that player's day", async (t) => {
  withDom(t);
  const { showBoard } = await import("../src/ui/board.js");
  const rows = [
    { position: 1, username: "Ann", tier: 9, killed: true, timeAlive: 700, clearTime: 300 },
    { position: 2, username: "Bob", tier: 6, killed: true, timeAlive: 400, clearTime: 350 },
    { position: 3, username: "Cy", tier: 4, killed: false, timeAlive: 120, clearTime: null },
  ];
  const root = new El("main");
  let backed = 0;
  const v = showBoard(root, { rows, mine: { position: 412, username: "Me", tier: 3, killed: false, timeAlive: 95, clearTime: null },
    onSearch: async (q) => (q === "an" ? ["Ann"] : []), onPlayer: async (n) => (n === "Ann" ? rows[0] : null), onBack: () => backed++ });
  const text = root.textContent;
  for (const s of ["#1 Ann", "6/6 +3", "#2 Bob", "#3 Cy", "4/6", "#412 Me", "3/6", "1:35"]) assert.ok(text.includes(s), s);
  assert.equal(all(root).filter((e) => e.className === "bd-row").length, 3);
  assert.equal(all(root).filter((e) => e.className === "bd-row mine").length, 1);
  const input = all(root).find((e) => e.tagName === "input");
  input.value = "an";
  input.listeners.input();
  await tick();
  const hit = all(root).find((e) => e.tagName === "button" && e.text === "Ann");
  assert.ok(hit);
  hit.listeners.click();
  await tick();
  assert.match(root.textContent, /#1 Ann · 6\/6 \+3 · 11:40/);
  all(root).find((e) => e.tagName === "button" && e.text === "Back").listeners.click();
  assert.equal(backed, 1);
  v.destroy();
});

test("the board says so when it has no rows or could not load", async (t) => {
  withDom(t);
  const { showBoard } = await import("../src/ui/board.js");
  const a = new El("main"); showBoard(a, { rows: [] });
  assert.match(a.textContent, /no runs yet today/);
  const b = new El("main"); showBoard(b, { rows: null, failed: true });
  assert.match(b.textContent, /board unavailable/);
  const c = new El("main"); showBoard(c, { rows: null });
  assert.match(c.textContent, /loading/);
});

test("the claim sheet validates as you type and shows 'taken' when the name is taken", async (t) => {
  withDom(t);
  const { showClaim, usernameProblem } = await import("../src/ui/claim.js");
  assert.equal(usernameProblem("ab"), "letters, digits and _ only, 3-16");
  assert.equal(usernameProblem("a b c"), "letters, digits and _ only, 3-16");
  assert.equal(usernameProblem("a".repeat(17)), "letters, digits and _ only, 3-16");
  assert.equal(usernameProblem("Mat_01"), null);
  const root = new El("main");
  let answer = { error: "taken" }, asked = [], closed = 0;
  const v = showClaim(root, async (n) => { asked.push(n); return answer; }, () => closed++);
  const input = all(root).find((e) => e.tagName === "input");
  const go = all(root).find((e) => e.tagName === "button" && e.text === "Claim");
  input.value = "a!"; input.listeners.input();
  assert.match(root.textContent, /letters, digits and _ only, 3-16/);
  assert.ok(go.disabled);
  input.value = "Mat"; input.listeners.input();
  assert.ok(!go.disabled);
  await go.listeners.click();
  assert.deepEqual(asked, ["Mat"]);
  assert.match(root.textContent, /taken/);
  assert.equal(closed, 0);
  answer = { ok: true };
  await go.listeners.click();
  assert.equal(closed, 1, "closes with true on success");
  v.destroy();
});

test("a verdict that lands after the rank is picked up by the recheck, in place on the result", async (t) => {
  withDom(t);
  const { showResult } = await import("../src/ui/result.js");
  let verdict = null;
  const client = { account: () => ({ id: "a", username: "Z" }), rank: async () => ({ percentile: 18, position: 412, total: 2290, top: null }), verdict: () => verdict };
  const line = await resultRankLine(client, result, "run1");
  assert.equal(line.text, "Top 18% today · #412 of 2,290 so far");
  verdict = { status: "rejected", reason: "x" };
  assert.equal(line.recheck(), "this run couldn't be verified");
  verdict = null;
  const root = new El("main");
  const v = showResult(root, result, { reveal: false, recheckMs: 5, rankLine: resultRankLine(client, result, "run1") });
  const close = all(root).find((e) => e.step === "close");
  await tick();
  assert.match(close.textContent, /Top 18% today/);
  verdict = { status: "rejected", reason: "x" };
  await new Promise((r) => setTimeout(r, 20));
  assert.match(close.textContent, /this run couldn't be verified/);
  assert.ok(!/Top 18%/.test(close.textContent));
  v.destroy();
});

test("a result reopened after a reload still gets the ranked line (the runId is kept per day)", async () => {
  const { saveRunId, loadRunId } = await import("../src/ranked.js");
  const m = new Map();
  const store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.equal(loadRunId(store, "2026-11-05"), null);
  saveRunId(store, "2026-11-05", "run9");
  const afterReload = loadRunId(store, "2026-11-05"); // a new page, same storage
  assert.equal(afterReload, "run9");
  assert.equal(loadRunId(store, "2026-11-06"), null);
  const client = { account: () => ({ id: "a", username: "Z" }), rank: async () => ({ percentile: 18, position: 412, total: 2290 }), verdict: () => null };
  assert.equal((await resultRankLine(client, result, afterReload)).text, "Top 18% today · #412 of 2,290 so far");
  const blocked = { getItem() { throw new Error("x"); }, setItem() { throw new Error("x"); } };
  saveRunId(blocked, "d", "r");
  assert.equal(loadRunId(blocked, "d"), null);
  assert.equal(loadRunId(undefined, "d"), null);
});

test("a board row shows the worn title and a swatch in the suit's two chip colours; a row without them is the plain line", async (t) => {
  withDom(t);
  const { showBoard } = await import("../src/ui/board.js");
  const { getSuit } = await import("../src/suits.js");
  const root = new El("main");
  showBoard(root, { rows: [{ position: 1, username: "Ace", tier: 6, killed: true, timeAlive: 190, clearTime: 190, title: "STEADY HANDS", suit: "chrome" },
    { position: 2, username: "Old", tier: 3, killed: false, timeAlive: 80, clearTime: null }] });
  const [first, second] = all(root).filter((e) => e.className === "bd-row");
  assert.deepEqual(first.children.map((c) => c.className), ["bd-suit", "bd-who", "bd-title"]);
  assert.equal(first.children[0].style.background, `linear-gradient(135deg,${getSuit("chrome").chip[0]} 0 55%,${getSuit("chrome").chip[1]} 55% 100%)`);
  assert.match(first.textContent, /#1 Ace .*STEADY HANDS/);
  assert.deepEqual(second.children.map((c) => c.className), ["bd-who"]);
});

// Board views (docs/2026-11-10-board-views-design.md): TODAY, ALL TIME, MINE.
test("mineModel: the best dive by the board's rank key, then every dive newest first", async () => {
  const { mineModel } = await import("../src/ui/board.js");
  const h = [
    { key: "2026-11-03", tierReached: 4, time: 200, clearTime: null, kills: 90, cleared: false, endlessTier: null },
    { key: "2026-11-04", tierReached: 6, time: 260, clearTime: 250, kills: 210, cleared: true, endlessTier: null },
    { key: "2026-11-05", tierReached: 6, time: 300, clearTime: 280, kills: 260, cleared: true, endlessTier: 8 },
    { key: "2026-11-06", tierReached: 6, time: 140, clearTime: 130, kills: 150, cleared: true, endlessTier: null },
  ];
  const m = mineModel(h);
  assert.deepEqual(m.best, { text: "5 Nov · 6/6 +2 · 5:00", sub: "260 kills" });
  assert.deepEqual(m.rows.map((r) => `${r.text} | ${r.sub}`), ["6 Nov · 6/6 · 2:20 | 150 kills", "5 Nov · 6/6 +2 · 5:00 | 260 kills", "4 Nov · 6/6 · 4:20 | 210 kills", "3 Nov · 4/6 · 3:20 | 90 kills"]);
  assert.deepEqual(mineModel([]), { best: null, rows: [] });
});

test("the board page switches between TODAY, ALL TIME and MINE", async (t) => {
  withDom(t);
  const { showBoard } = await import("../src/ui/board.js");
  const root = new El("main");
  const asked = [];
  const history = [{ key: "2026-11-04", tierReached: 3, time: 95, clearTime: null, kills: 40, cleared: false, endlessTier: null }];
  const v = showBoard(root, { rows: [{ position: 1, username: "Ann", tier: 6, killed: true, timeAlive: 300, clearTime: 300 }], history, onTab: (tab) => asked.push(tab) });
  const tab = (label) => all(root).find((e) => e.tagName === "button" && e.text === label);
  assert.match(root.textContent, /TODAY/);
  tab("ALL TIME").listeners.click();
  assert.deepEqual(asked, ["alltime"]);
  assert.match(root.textContent, /loading/);
  v.set({ rows: [{ position: 1, username: "Ann", day: "2026-11-02", tier: 6, killed: true, timeAlive: 250, clearTime: 250 }] });
  assert.match(root.textContent, /#1 Ann · 6\/6 · 4:10 2 NOV/);
  tab("MINE").listeners.click();
  assert.deepEqual(asked, ["alltime"]);  // MINE is this device's history: no call
  assert.match(root.textContent, /BEST/);
  assert.match(root.textContent, /4 Nov · 3\/6 · 1:35 40 kills/);
  const empty = new El("main");
  showBoard(empty, { rows: [], history: [] });
  all(empty).find((e) => e.tagName === "button" && e.text === "MINE").listeners.click();
  assert.match(empty.textContent, /no dives on this device yet/);
});
