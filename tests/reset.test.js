import { test } from "node:test";
import assert from "node:assert/strict";
import { createStorage } from "../src/storage.js";
import { createGame } from "../src/game.js";

const KEY = "2026-01-01";

function fakeBackend() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}

test("clearAttempt forgets the day's attempt and result in the backend and in memory", () => {
  const backend = fakeBackend();
  const storage = createStorage(backend);
  storage.saveResult(KEY, { key: KEY, cleared: false });
  assert.ok(storage.getAttempt(KEY));
  storage.clearAttempt(KEY);
  assert.equal(storage.getAttempt(KEY), null);
  assert.equal(backend.m.size, 0);
  assert.equal(createGame(KEY, storage).state, "briefing");
});

test("clearAttempt leaves other days and hints alone, and survives a throwing backend", () => {
  const backend = fakeBackend();
  const storage = createStorage(backend);
  storage.startAttempt(KEY);
  storage.startAttempt("2026-01-02");
  storage.markHint("pod");
  storage.clearAttempt(KEY);
  assert.ok(storage.getAttempt("2026-01-02"));
  assert.ok(storage.hintSeen("pod"));
  const throwing = createStorage({ getItem() { throw new Error("x"); }, setItem() { throw new Error("x"); }, removeItem() { throw new Error("x"); } });
  throwing.startAttempt(KEY);
  assert.doesNotThrow(() => throwing.clearAttempt(KEY));
  assert.equal(throwing.getAttempt(KEY), null);
});

test("showResult adds a working Reset run button only when onReset is given", async (t) => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  class El { constructor(tag) { this.tagName = tag; this.children = []; this.style = {}; this.className = ""; this.listeners = {}; this.text = ""; }
    set textContent(v) { this.text = String(v); } get textContent() { return this.text; }
    appendChild(c) { this.children.push(c); return c; } append(...cs) { cs.forEach((c) => this.appendChild(c)); }
    remove() {} setAttribute() {} addEventListener(type, fn) { this.listeners[type] = fn; } }
  globalThis.document = { head: new El("head"), getElementById: () => null, createElement: (x) => new El(x), createElementNS: (_n, x) => new El(x) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  const { showResult } = await import("../src/ui/result.js");
  const result = { key: KEY, build: [], tierReached: 2, cleared: false, path: [] };
  const all = (el) => [el, ...el.children.flatMap((c) => (typeof c === "object" ? all(c) : []))];
  const buttons = (root) => all(root).filter((c) => c.tagName === "button").map((b) => b.textContent);

  const plain = new El("main");
  showResult(plain, result);
  assert.ok(!buttons(plain).includes("Reset run"));

  let resets = 0;
  const root = new El("main");
  showResult(root, result, { onReset: () => resets++ });
  const reset = all(root).find((c) => c.tagName === "button" && c.textContent === "Reset run");
  assert.ok(reset);
  reset.listeners.click();
  assert.equal(resets, 1);
});
