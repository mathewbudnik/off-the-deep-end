import { test } from "node:test";
import assert from "node:assert/strict";
import { createStorage } from "../src/storage.js";
import { HINTS, createHintQueue, HINT_SECONDS, HINT_STALE_SECONDS } from "../src/ui/hints.js";
import { CHALLENGE_TYPES } from "../src/challenges.js";
import { createWorld, startTier, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { TERMINAL_CSS } from "../src/ui/lab.js";
import { skipCue } from "./skip-cue.js";

const fakeRoot = () => {
  const shown = [];
  return {
    shown,
    ownerDocument: { createElement: () => ({ style: {}, remove() { this.gone = true; } }) },
    appendChild(e) { shown.push(e); },
  };
};
const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };

test("every hint kind has a line of at most 60 characters", () => {
  const kinds = ["pod", "boss", ...CHALLENGE_TYPES.map((t) => "event:" + t)];
  for (const k of kinds) assert.ok(HINTS[k] && HINTS[k].length <= 60, k);
});

test("a kind is shown once and never again with the same storage", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const store = new Map();
  const backend = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const root = fakeRoot();
  const q = createHintQueue(root, createStorage(backend));
  q.push("pod"); q.push("pod");
  assert.equal(root.shown.length, 1);
  t.mock.timers.tick(HINT_SECONDS * 1000);
  assert.ok(root.shown[0].gone);
  q.push("pod");
  assert.equal(root.shown.length, 1);
  q.destroy();
  const again = fakeRoot(); // a new session on the same device
  const q2 = createHintQueue(again, createStorage(backend));
  q2.push("pod");
  assert.equal(again.shown.length, 0);
  q2.push("boss"); // other kinds still show, one at a time
  q2.push("event:hunt");
  assert.equal(again.shown.length, 1);
  t.mock.timers.tick(HINT_SECONDS * 1000);
  assert.equal(again.shown.length, 2);
  q2.destroy();
});

test("storage that throws never breaks hints; memory stops a repeat in the session", () => {
  const s = createStorage(throwing);
  assert.equal(s.hintSeen("pod"), false);
  assert.doesNotThrow(() => s.markHint("pod"));
  assert.equal(s.hintSeen("pod"), true);
});

test("the world pushes a pod hint on landing and an event hint when a hunt starts", () => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "run")));
  w.events.hint.length = 0;
  w.podSpecs = [{ tier: 1, at: 0, index: 0, candidates: Array(6).fill({ x: 100, y: 100 }) }]; w.podNext = 0;
  update(w, 1 / 60, { mx: 0, my: 0, dash: false });
  assert.ok(w.events.hint.includes("pod"), JSON.stringify(w.events.hint));
  w.challenges[w.tier - 1] = [{ tier: w.tier, type: "hunt", at: 0, reward: "heal" }]; w.eventNext = 0; w.challenge = null;
  update(w, 1 / 60, { mx: 0, my: 0, dash: false });
  assert.ok(w.events.hint.includes("event:hunt"), JSON.stringify(w.events.hint));
});

test("the toast sits below the .dl overlays so it never covers the cards", () => {
  const root = fakeRoot();
  const q = createHintQueue(root, createStorage({ getItem: () => null, setItem() {} }));
  q.push("pod");
  const z = Number(/z-index:\s*(-?\d+)/.exec(root.shown[0].style.cssText)[1]);
  assert.ok(z < Number(/\.dl\{[^}]*z-index:(\d+)/.exec(TERMINAL_CSS)[1]));
  q.destroy();
});

test("a queued hint that waited too long is dropped unseen and can show later", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const root = fakeRoot(), s = createStorage({ getItem: () => null, setItem() {} });
  const q = createHintQueue(root, s);
  q.push("pod"); q.push("boss"); q.push("event:hunt"); // hunt waits two toasts, longer than HINT_STALE_SECONDS
  assert.ok(2 * HINT_SECONDS > HINT_STALE_SECONDS && HINT_SECONDS < HINT_STALE_SECONDS);
  t.mock.timers.tick(HINT_SECONDS * 1000);
  assert.equal(root.shown.length, 2, "boss, second in line, still shows");
  t.mock.timers.tick(HINT_SECONDS * 1000);
  assert.equal(root.shown.length, 2, "hunt went stale");
  assert.equal(s.hintSeen("event:hunt"), false);
  q.push("event:hunt");
  assert.equal(root.shown.length, 3);
  assert.equal(root.shown[2].textContent, HINTS["event:hunt"]);
  q.destroy();
});

test("clear() removes the current toast and the queue, and the queue keeps working", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const root = fakeRoot();
  const q = createHintQueue(root, createStorage({ getItem: () => null, setItem() {} }));
  q.push("pod"); q.push("boss");
  q.clear();
  assert.ok(root.shown[0].gone);
  t.mock.timers.tick(HINT_SECONDS * 1000);
  assert.equal(root.shown.length, 1, "the queued boss hint was cleared");
  q.push("event:hunt");
  assert.equal(root.shown.length, 2);
  q.destroy();
});

test("main.js clears hints whenever input is off (menus, result)", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /if \(!readInput\.enabled\) hints\.clear\(\);/);
});
