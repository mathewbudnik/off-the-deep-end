// Task 15: the rank line, the claim sheet and the board page (DOM stub as in boss-kill.test.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { rankLine, topLine, resultRankLine, rivalLine, histModel } from "../src/ui/board.js";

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

test("the result card holds the rank line once it arrives, and a guest's claim button opens the sheet", async (t) => {
  withDom(t);
  const { showResult } = await import("../src/ui/result.js");
  const root = new El("main");
  let claimed = 0;
  const v = showResult(root, result, { reveal: false, rankLine: Promise.resolve({ text: "Would have placed top 18% today. Claim a name to rank tomorrow.", top: "#1 Mat · 6/6 · 5:00", guest: true }), onClaim: (done) => { claimed++; done(); } });
  const close = all(root).find((e) => e.className === "rp-close");
  assert.ok(!close.textContent.includes("Would have placed"), "empty placeholder first");
  await tick();
  assert.match(close.textContent, /Would have placed top 18% today/);
  assert.match(all(root).find((e) => e.className === "rp-more").textContent, /#1 Mat · 6\/6 · 5:00/, "the board's top line is in the full file");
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
  const close = all(root).find((e) => e.className === "rp-close");
  assert.ok(!/placed|Top|unavailable/.test(close.textContent));
  const root2 = new El("main");
  showResult(root2, result, { reveal: false });
  assert.equal(all(root2).find((e) => e.className === "rp-close").children.filter((c) => c.className === "rp-rank").length, 0, "no board: no placeholder");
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
  for (const s of ["1 Ann", "6/6 +3", "2 Bob", "3 Cy", "4/6", "412 Me", "3/6", "1:35"]) assert.ok(text.includes(s), s);
  assert.equal(all(root).filter((e) => e.className === "bd-row bd-plate").length, 3);
  assert.equal(all(root).filter((e) => e.className === "bd-row bd-plate mine").length, 1);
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
  const close = all(root).find((e) => e.className === "rp-close");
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
  const [first, second] = all(root).filter((e) => e.className === "bd-row bd-plate");
  assert.deepEqual(first.children.map((c) => c.className), ["bd-rank bd-badge1", "bd-body", "bd-pts"]);
  const body = first.children[1];
  assert.deepEqual(body.children.map((c) => c.className), ["bd-line", "bd-title"]);
  assert.deepEqual(body.children[0].children.map((c) => c.className), ["bd-suit", "bd-who"]);
  assert.equal(body.children[0].children[0].style.background, `linear-gradient(135deg,${getSuit("chrome").chip[0]} 0 55%,${getSuit("chrome").chip[1]} 55% 100%)`);
  assert.match(first.textContent, /1 +Ace .*STEADY HANDS/);
  assert.deepEqual(second.children[1].children.map((c) => c.className), ["bd-line"], "no title, no suit: the name alone");
  assert.deepEqual(second.children[1].children[0].children.map((c) => c.className), ["bd-who"]);
});

// The board by score (score design S3): rows lead with the score, the top three wear tags, the debrief shows the histogram and the rival.
test("a scored row puts the score over its depth and time; the top three wear the gold, silver and copper tags", async (t) => {
  withDom(t);
  const { showBoard } = await import("../src/ui/board.js");
  const root = new El("main");
  const rows = [1, 2, 3, 4, 1234].map((position) => ({ position, username: "D" + position, score: 41220 - position, tier: 6, killed: true, timeAlive: 300, clearTime: 300 }));
  showBoard(root, { rows: [...rows, { position: 1235, username: "Elder", score: null, tier: 9, killed: true, timeAlive: 700, clearTime: 300 }] });
  const plates = all(root).filter((e) => e.className.startsWith("bd-row bd-plate"));
  assert.deepEqual(plates.map((p) => p.children[0].className), ["bd-rank bd-badge1", "bd-rank bd-badge2", "bd-rank bd-badge3", "bd-rank", "bd-rank", "bd-rank"]);
  assert.equal(plates[4].children[0].style.fontSize, "14px", "a four-digit place shrinks to fit the socket");
  assert.deepEqual(plates[0].children[2].children.map((c) => c.text), ["41,219", "6/6 · 5:00"]);
  assert.deepEqual(plates[5].children[2].children.map((c) => c.text), ["6/6 +3", "11:40"], "a run from before the score shows its depth");
});

test("topLine and the search line carry the score when the run has one", () => {
  assert.equal(topLine({ username: "Mat", score: 41220, tier: 6, timeAlive: 300, killed: true }), "#1 Mat · 41,220 · 6/6 · 5:00");
  assert.equal(topLine({ username: "Mat", score: 0, tier: 1, timeAlive: 30, killed: false }), "#1 Mat · 0 · 1/6 · 0:30");
});

test("rivalLine: the one name above you and the gap; first place says so; nothing without a board", () => {
  const rank = (rival, position = 4) => ({ percentile: 40, position, total: 10, rival });
  assert.equal(rivalLine(rank({ username: "Kelp_Queen", score: 9000, ahead: 340 })), "Kelp_Queen is 340 ahead");
  assert.equal(rivalLine(rank({ username: "Kelp_Queen", score: 9000, ahead: 12345 })), "Kelp_Queen is 12,345 ahead");
  assert.equal(rivalLine(rank({ username: "Twin", score: 9000, ahead: 0 })), "Twin is just ahead", "the same score, ahead on depth");
  assert.equal(rivalLine(rank({ username: "Elder", score: null, ahead: null })), "Elder is just ahead");
  assert.equal(rivalLine(rank(null, 1)), "top of the board");
  assert.equal(rivalLine(rank(null, 3)), null);
  assert.equal(rivalLine(null), null);
  assert.equal(rivalLine({ percentile: null, position: 1, total: 0, rival: null }), null);
});

test("histModel: bars relative to the fullest bin, a lone run still a sliver, yours marked", () => {
  const m = histModel({ bins: [0, 1, 10, 5], max: 4000, mine: 3 });
  assert.deepEqual(m.bars.map((b) => b.h), [0, 0.1, 1, 0.5]);
  assert.deepEqual(m.bars.map((b) => b.mine), [false, false, false, true]);
  assert.equal(histModel({ bins: [0, 1, 100], max: 1, mine: null }).bars[1].h, 0.08);
  assert.equal(histModel(null), null);
  assert.equal(histModel({ bins: [] }), null);
});

test("resultRankLine sends the run's score and passes on the histogram and the rival", async () => {
  const calls = [];
  const rank = { percentile: 40, position: 4, total: 10, top: { username: "Ann", score: 50000, tier: 6, timeAlive: 300, killed: true },
    histogram: { bins: [1, 2, 3], max: 50000, mine: 1 }, rival: { username: "Kelp_Queen", score: 9000, ahead: 340 } };
  const client = { account: () => null, rank: async (...a) => { calls.push(a); return rank; }, verdict: () => null };
  const r = await resultRankLine(client, { ...result, score: { total: 8660 } }, null);
  assert.equal(calls[0][2], 8660);
  assert.deepEqual(r.histogram, rank.histogram);
  assert.equal(r.rival, "Kelp_Queen is 340 ahead");
  assert.equal(r.top, "#1 Ann · 50,000 · 6/6 · 5:00");
  await resultRankLine(client, result, null);
  assert.equal(calls[1][2], null, "a result from before the score sends none");
});

test("the full file shows the histogram CRT and the rival tag for the rank", async (t) => {
  withDom(t);
  const { showResult } = await import("../src/ui/result.js");
  const root = new El("main");
  const v = showResult(root, result, { reveal: false, rankLine: Promise.resolve({ text: "Top 40% today · #4 of 10 so far", top: "", guest: false,
    histogram: { bins: [1, 2, 3, 0], max: 9000, mine: 2 }, rival: "Kelp_Queen is 340 ahead" }) });
  await tick();
  const close = all(root).find((e) => e.className === "rp-more"); // the card keeps the line; the spread is in the full file (daily cut step 6)
  const hist = all(close).find((e) => e.className === "bd-hist");
  assert.ok(hist, "the histogram");
  const bars = all(hist).filter((e) => e.className.startsWith("bd-bar"));
  assert.equal(bars.length, 4);
  assert.equal(bars[2].className, "bd-bar mine");
  assert.match(bars[2].textContent, /YOU/);
  assert.equal(all(close).find((e) => e.className === "bd-rival").text, "Kelp_Queen is 340 ahead");
  v.destroy();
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
  assert.deepEqual(mineModel([]), { best: null, rows: [], records: null });
});

test("records on MINE: a best for each stat, the last 14 days' scores ending on the newest dive, lifetime totals", async () => {
  const { recordsModel, lifetimeLine, mineModel } = await import("../src/ui/board.js");
  const h = [
    { key: "2026-10-20", tierReached: 3, time: 100, clearTime: null, kills: 400, cleared: false, score: 9000, bestChain: 30 }, // outside the 14 days
    { key: "2026-11-01", tierReached: 6, time: 260, clearTime: 250, kills: 210, cleared: true, score: 41220, bestChain: 133 },
    { key: "2026-11-03", tierReached: 6, time: 140, clearTime: 130, kills: 150, cleared: true, score: 30010, bestChain: 80 },
    { key: "2026-11-05", tierReached: 4, time: 200, clearTime: null, kills: 90, cleared: false, score: null, bestChain: null }, // from before the score
  ];
  const r = recordsModel(h);
  assert.deepEqual(r.bests.map((b) => `${b.label} ${b.value}`), ["SCORE 41,220", "CHAIN 133", "KILLS 400", "CLEAR 2:10", "DEEP 6/6"]);
  assert.equal(r.line.bins.length, 14);
  assert.equal(r.line.mine, 13);
  assert.deepEqual([r.line.bins[13], r.line.bins[11], r.line.bins[9], r.line.bins[0]], [0, 30010, 41220, 0], "5 Nov is today's bar; 3 Nov and 1 Nov two and four back");
  assert.equal(r.line.bins.reduce((a, b) => a + b, 0), 71230, "20 Oct is outside the line");
  assert.deepEqual(r.lifetime, { dives: 4, kills: 850, cleared: 2 });
  assert.equal(lifetimeLine(r.lifetime), "4 dives · 850 kills · 2 contained");
  assert.equal(recordsModel([]), null);
  assert.deepEqual(recordsModel([{ key: "2026-11-05", tierReached: 2, time: 30, kills: 3 }]).bests.map((b) => b.value), ["--", "--", "3", "--", "2/6"]);
  assert.equal(mineModel(h).rows[1].sub, "30,010 · 150 kills", "a dive's line carries its score");
});

test("MINE shows the records over the dives; TODAY's stat tabs ask for that stat and the rows show it", async (t) => {
  withDom(t);
  const { showBoard } = await import("../src/ui/board.js");
  const root = new El("main"), asked = [];
  const rows = [{ position: 1, runId: "r1", username: "Ace", score: 41220, kills: 300, bestChain: 133, tier: 6, killed: true, timeAlive: 300, clearTime: 190 }];
  const opened = [];
  const v = showBoard(root, { rows, onTab: (tab, by) => asked.push([tab, by]), onRow: (r) => opened.push(r.runId),
    history: [{ key: "2026-11-05", tierReached: 6, time: 260, clearTime: 250, kills: 210, cleared: true, score: 41220, bestChain: 133 }] });
  const plate = all(root).find((e) => e.className.startsWith("bd-row bd-plate"));
  assert.match(plate.className, /bd-open/);
  plate.listeners.click();
  assert.deepEqual(opened, ["r1"], "a row with a run opens its file");
  all(root).find((e) => e.tagName === "button" && e.text === "CHAIN").listeners.click();
  assert.deepEqual(asked, [["today", "chain"]]);
  assert.equal(v.by(), "chain");
  v.set({ rows });
  assert.equal(all(root).find((e) => e.className === "bd-score").text, "133 chain");
  assert.equal(all(root).find((e) => e.className === "bd-depth").text, "41,220 · 6/6");
  all(root).find((e) => e.tagName === "button" && e.text === "MINE").listeners.click();
  const text = root.textContent;
  for (const s of ["RECORDS", "SCORE", "41,220", "LAST 14 DAYS", "1 dive · 210 kills · 1 contained", "BEST", "EVERY DIVE"]) assert.ok(text.includes(s), s);
  assert.ok(all(root).some((e) => e.className === "bd-hist"), "the 14-day line on the CRT");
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
  tab("SEASON").listeners.click();
  assert.deepEqual(asked, ["alltime"]);
  assert.match(root.textContent, /loading/);
  v.set({ rows: [{ position: 1, username: "Ann", day: "2026-11-02", tier: 6, killed: true, timeAlive: 250, clearTime: 250 }] });
  assert.match(root.textContent, /1 Ann 2 NOV 6\/6 4:10/);
  tab("MINE").listeners.click();
  assert.deepEqual(asked, ["alltime"]);  // MINE is this device's history: no call
  assert.match(root.textContent, /BEST/);
  assert.match(root.textContent, /4 Nov · 3\/6 · 1:35 40 kills/);
  const empty = new El("main");
  showBoard(empty, { rows: [], history: [] });
  all(empty).find((e) => e.tagName === "button" && e.text === "MINE").listeners.click();
  assert.match(empty.textContent, /no dives on this device yet/);
});

test("ruleBests: a best score per rule once it's been dived twice, best first; quiet days count, unrecorded dives don't", async () => {
  const { ruleBests, recordsModel } = await import("../src/ui/board.js");
  const d = (key, rule, score) => ({ key, rule, score, tierReached: 3, time: 60, kills: 10 });
  const h = [d("2026-11-01", "swarm", 500), d("2026-11-03", "swarm", 900), d("2026-11-02", "longChain", 300),
    d("2026-11-04", null, 200), d("2026-11-11", null, 250), d("2026-11-05", "longChain", 100), d("2026-11-06", "noRerolls", 9999),
    d("2026-10-20", undefined, 50000)];
  assert.deepEqual(ruleBests(h), [
    { name: "SWARM", value: "900", dives: 2 }, { name: "LONG CHAIN", value: "300", dives: 2 }, { name: "QUIET", value: "250", dives: 2 }]);
  assert.deepEqual(ruleBests([]), []);
  assert.equal(recordsModel(h).byRule.length, 3);
});

test("a filed dive keeps its daily rule for MINE's per-rule bests", async () => {
  const { createStorage } = await import("../src/storage.js");
  const st = createStorage();
  st.recordDive({ key: "2026-11-21", rule: "swarm", stats: { kills: 1, time: 10 }, score: { total: 50 } });
  st.recordDive({ key: "2026-11-22", rule: null, stats: { kills: 1, time: 10 }, score: { total: 60 } });
  const hist = st.history();
  assert.equal(hist.find((r) => r.key === "2026-11-21").rule, "swarm");
  assert.equal(hist.find((r) => r.key === "2026-11-22").rule, null);
});

test("a small board's rank line gives the place, not a percent", () => {
  assert.equal(rankLine({ ranked: true, rank: { percentile: 100, position: 1, total: 1 } }), "#1 of 1 today so far");
  assert.equal(rankLine({ ranked: false, rank: { percentile: 60, position: 3, total: 5 } }), "Would have placed #3 of 5 today. Claim a name to rank tomorrow.");
  assert.equal(rankLine({ ranked: true, rank: { percentile: 25, position: 5, total: 20 } }), "Top 25% today · #5 of 20 so far");
});
