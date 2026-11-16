import { test } from "node:test";
import assert from "node:assert/strict";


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
import { labLines, inviteText, cleanCode, labName } from "../src/ui/lab-board.js";

// Viral loop V5: the board's LAB tab.
const lab = { code: "K7QX2M", owner: "Mat", members: 3 };
const board = { ...lab, rows: [{ position: 1, username: "Kim", tier: 6, killed: true, timeAlive: 300, runId: "run-kim" }], waiting: ["ana", "Zed"] };

test("the lab's words: whose lab, how many, how many dived, and who is still to dive", () => {
  assert.deepEqual(labLines(lab, board), { head: "LAB K7QX2M · Mat's lab", sub: "3 subjects · 1 dived today", waiting: "still to dive: ana, Zed" });
  assert.equal(labLines({ ...lab, members: 1 }, { ...board, members: 1, rows: [], waiting: ["Mat"] }).sub, "1 subject · 0 dived today");
  assert.equal(labLines(lab, { ...board, waiting: [] }).waiting, "everyone has dived");
  assert.equal(labName({ code: "X" }), "a lab");
  const inv = inviteText("K7QX2M", { origin: "https://daily-lab.pages.dev", pathname: "/" });
  assert.match(inv, /Code K7QX2M\nhttps:\/\/daily-lab\.pages\.dev\/\?lab=K7QX2M$/);
  assert.ok(!/[!]/.test(inv) && !/[\u{1F300}-\u{1FAFF}]/u.test(inv), "the lab's voice, no emoji");
  assert.equal(cleanCode(" k7q-x2m "), "K7QX2M");
});

test("the LAB tab: no lab offers start and join; a lab shows its rows (tap to watch), who's waiting, and the invite", async (t) => {
  const { El, all } = fakeDom(t);
  const { showBoard } = await import("../src/ui/board.js");
  let state = { kind: "none" };
  const did = [];
  const labs = {
    load: async () => state, choose: (c) => did.push(["choose", c]), watch: (id) => did.push(["watch", id]),
    make: async () => { did.push(["make"]); state = { kind: "lab", labs: [lab], lab, board }; return { lab }; },
    join: async (c) => { did.push(["join", c]); return { error: "not_found" }; },
    leave: async () => true, invite: async () => "copied",
  };
  const root = new El("div");
  const view = showBoard(root, { rows: [], labs });
  const tabs = all(root).filter((e) => (e.className || "").includes("bd-tab"));
  assert.deepEqual(tabs.map((b) => b.text), ["TODAY", "ALL TIME", "LAB", "MINE"]);
  tabs[2].listeners.click();
  await settle();
  assert.equal(view.tab(), "lab");
  const text = () => all(root).map((e) => e.text).join("|");
  assert.match(text(), /A lab is a board for your friends/);
  const code = all(root).find((e) => e.className === "lb-code");
  code.value = "nope";
  all(root).find((e) => e.text === "JOIN").listeners.click();
  await settle();
  assert.match(text(), /a code is 6 letters and numbers/, "checked before any call");
  assert.equal(did.length, 0);
  code.value = "zzzzzz";
  all(root).find((e) => e.text === "JOIN").listeners.click();
  await settle();
  assert.deepEqual(did, [["join", "ZZZZZZ"]]);
  assert.match(text(), /no lab with that code/);
  all(root).find((e) => e.text === "START A LAB").listeners.click();
  await settle(); await settle();
  assert.deepEqual(did.slice(1), [["make"], ["choose", "K7QX2M"]]);
  assert.match(text(), /LAB K7QX2M · Mat's lab/);
  assert.match(text(), /still to dive: ana, Zed/);
  const row = all(root).find((e) => e.text.startsWith("#1 Kim"));
  row.listeners.click();
  assert.deepEqual(did.at(-1), ["watch", "run-kim"]);
  all(root).find((e) => e.text === "INVITE").listeners.click();
  await settle();
  assert.match(text(), /invite link copied/);
  view.destroy();
});

test("without lab handlers the board keeps its three tabs", async (t) => {
  const { El, all } = fakeDom(t);
  const { showBoard } = await import("../src/ui/board.js");
  const root = new El("div");
  showBoard(root, { rows: [] }).destroy();
  assert.deepEqual(all(root).filter((e) => (e.className || "").includes("bd-tab")).map((b) => b.text), ["TODAY", "ALL TIME", "MINE"]);
});
