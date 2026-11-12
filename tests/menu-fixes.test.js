// Menu fixes (Mathew 2026-11-11 playtest): settings and pause took no taps, a stray CSS line unstyled TRANSMIT FILE,
// how-to went dead after the dive, the records footer sat over the last rows, and practice dossiers read "DIVE #-5134".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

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

const cssOf = (file) => [...readFileSync(file, "utf8").matchAll(/const CSS = `([\s\S]*?)`;/g)].map((m) => m[1].replace(/\$\{[^}]*\}/g, "x").replace(/\/\*[\s\S]*?\*\//g, ""));
const rules = (css) => { // top-level "selector{body}" pairs; throws when the braces don't balance
  const out = []; let depth = 0, start = 0, sel = "";
  for (let i = 0; i < css.length; i++) {
    if (css[i] === "{") { if (depth++ === 0) { sel = css.slice(start, i).trim(); start = i + 1; } }
    else if (css[i] === "}") { if (--depth < 0) throw new Error(`stray } after: ${css.slice(Math.max(0, i - 60), i)}`); if (depth === 0) { out.push([sel, css.slice(start, i)]); start = i + 1; } }
  }
  if (depth) throw new Error("unclosed {");
  return out;
};

test("every screen's CSS balances its braces (a stray line swallows the rule after it)", () => {
  for (const f of readdirSync("src/ui").filter((x) => x.endsWith(".js"))) for (const css of cssOf(`src/ui/${f}`)) {
    for (const [sel] of rules(css)) assert.ok(!/[;]|:\s*[a-z-]+\(/.test(sel.replace(/:(?:is|not|where|has|nth-child|nth-of-type)\([^)]*\)/g, "")) || sel.startsWith("@"), `${f}: "${sel.slice(0, 60)}" is not a selector`);
  }
});

test("the settings and pause sheets take their own taps (#ui is pointer-events:none)", () => {
  assert.match(readFileSync("index.html", "utf8"), /#ui \{[^}]*pointer-events: none/);
  for (const [file, sel] of [["src/ui/settings.js", ".st-wrap"], ["src/ui/pause.js", ".ps-wrap"]]) {
    const body = cssOf(file).flatMap(rules).find(([s]) => s === sel)?.[1];
    assert.match(body ?? "", /pointer-events:auto/, sel);
  }
});

test("settings' dark row slots stay on the settings sheet, off the records screen's rows", () => {
  const sels = cssOf("src/ui/settings.js").flatMap(rules).map(([s]) => s);
  assert.ok(!sels.includes(".st-row"), "an unscoped .st-row styles stats.js too");
  assert.ok(sels.includes(".st-sheet .st-row"));
});

async function home(t, after) {
  const { El, all } = fakeDom(t);
  const { showHome, homeModel } = await import("../src/ui/home.js");
  const today = "2026-01-02", history = after ? [{ key: today, day: today, tierReached: 1, kills: 3, time: 40, build: [] }] : [];
  const model = homeModel({ todayKey: today, history, profile: { subject: "0427" }, spent: after, now: new Date(Date.UTC(2026, 0, 2, 12)),
    result: after ? { key: today, dive: 1, tierReached: 1, cleared: false, build: [], stats: { kills: 3, time: 40 } } : null });
  const root = new El("div"), calls = [];
  const view = showHome(root, model, { weapon: "pistol", todayKey: today, onHowTo: () => calls.push("howto"), onOpenFile: () => calls.push("file"), onDive: () => calls.push("dive") });
  t.after(() => view.destroy());
  return { els: all(root), calls, model };
}

test("the how-to sticky opens the tutorial before and after the dive", async (t) => {
  for (const after of [false, true]) {
    const { els, calls } = await home(t, after);
    els.find((e) => e.attrs["aria-label"] === "How to play").listeners.click();
    assert.deepEqual(calls, ["howto"], after ? "after" : "before");
  }
});

test("after the dive the specimen file is the DIVE button's twin, under its own label", async (t) => {
  const { els, calls, model } = await home(t, true);
  assert.ok(model.after && model.file, "the fixture has a filed dive");
  const b = els.find((e) => e.tagName === "button" && e.className.split(" ").includes("hm-dive"));
  assert.equal(b.text, "OPEN");
  b.listeners.click();
  assert.deepEqual(calls, ["file"]);
  assert.ok(els.some((e) => e.text === "SPECIMEN FILE"));
});

test("a practice dossier says PRACTICE, never a negative dive number", async () => {
  const { diveNumber } = await import("../src/daily.js");
  assert.ok(diveNumber("2026-01-01") < 1, "practice keys come before the first dive");
  assert.match(readFileSync("src/ui/briefing.js", "utf8"), /diveNumber\(day\.key\) >= 1 \? `DIVE #\$\{diveNumber\(day\.key\)\}` : "PRACTICE"/);
});
