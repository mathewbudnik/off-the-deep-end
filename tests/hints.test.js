import { test } from "node:test";
import assert from "node:assert/strict";
import { createStorage } from "../src/storage.js";
import { HINTS, REEL_NOTES, createHintQueue, fightHints, reelNote, HINT_SECONDS, HINT_STALE_SECONDS, INTRODUCED } from "../src/ui/hints.js";
import { ENEMY_TYPES } from "../src/waves.js";
import { borrowsSheet, sheetBase, idleSheet } from "../src/render/enemy-sheets.js";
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
  const kinds = ["pod", "boss", ...CHALLENGE_TYPES.map((t) => "event:" + t), "meter", "status:rupture", "status:toxin", "layerBreak"];
  for (const k of kinds) assert.ok(HINTS[k] && HINTS[k].length <= 60, k);
  for (const k of ["pip", "reroll"]) assert.ok(REEL_NOTES[k] && REEL_NOTES[k].length <= 60, k);
  for (const l of [...Object.values(HINTS), ...Object.values(REEL_NOTES)]) assert.doesNotMatch(l, /\b(best|synergy|combo|strongest|recommended|pair with)\b/i, l);
});

// Flow design §3: first sightings, read from the frame's world before main.js drains its events.
test("fightHints names a filling meter, each status that goes off and a layer break", () => {
  const w = (enemies, status = [], layerBreak = []) => ({ enemies, events: { status, layerBreak } });
  assert.deepEqual(fightHints(w([{ meters: { rupture: { v: 0 } } }])), []);
  assert.deepEqual(fightHints(w([{ meters: { rupture: { v: 12 } } }])), ["meter"]);
  assert.deepEqual(fightHints(w([], [{ kind: "toxin" }, { kind: "toxin" }, { kind: "rupture" }])), ["status:toxin", "status:rupture"]);
  assert.deepEqual(fightHints(w([], [], [{ layer: 0 }])), ["layerBreak"]);
});

test("each special enemy is introduced the first time a live one is on screen; grunts are not", () => {
  const w = (enemies) => ({ enemies, events: {} });
  assert.deepEqual(fightHints(w([{ type: "swarmer", hp: 5 }, { type: "runner", hp: 5 }])), []);
  assert.deepEqual(fightHints(w([{ type: "eel", hp: 5 }, { type: "spitter", hp: 0 }])), ["enemy:eel"], "a dead one is not a sighting");
  for (const t of INTRODUCED) assert.ok(HINTS["enemy:" + t] && HINTS["enemy:" + t].length <= 60, t);
  for (const t of INTRODUCED) assert.ok(ENEMY_TYPES[t], `${t} is a real enemy type`);
});

test("an enemy on a borrowed sheet is tinted in its own colour; the eel no longer matches the lunger", () => {
  assert.deepEqual(Object.keys(ENEMY_TYPES).filter(borrowsSheet).sort(), ["bloater", "brood", "eel", "puffer", "shieldbearer", "spitter"]);
  assert.notEqual(ENEMY_TYPES.shieldbearer.colour, ENEMY_TYPES.lunger.colour);
  assert.notEqual(ENEMY_TYPES.brood.colour, ENEMY_TYPES.swarmer.colour);
  assert.notEqual(ENEMY_TYPES.bloater.colour, ENEMY_TYPES.swarmer.colour);
  assert.notEqual(ENEMY_TYPES.bloater.colour, ENEMY_TYPES.puffer.colour);
  assert.notEqual(ENEMY_TYPES.eel.colour, ENEMY_TYPES.lunger.colour);
  assert.notEqual(ENEMY_TYPES.spitter.colour, ENEMY_TYPES.runner.colour);
  assert.notEqual(ENEMY_TYPES.puffer.colour, ENEMY_TYPES.swarmer.colour);
});

test("a special switches to its own sheet the moment one is loaded, with no code change", () => {
  const none = () => false, spitterArt = (n) => n === "mutants/spitter_idle";
  assert.equal(sheetBase("spitter", none), "runner");
  assert.equal(sheetBase("spitter", spitterArt), "spitter");
  assert.equal(idleSheet("spitter", spitterArt), "mutants/spitter_idle");
  assert.equal(sheetBase("eel", spitterArt), "lunger", "only the type whose art landed");
  assert.equal(sheetBase("marked", () => true), "marked_target", "a renamed family is not a loan");
});

test("a hint waits out a boss attack and shows once the attack ends", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  let busy = true;
  const root = fakeRoot(), q = createHintQueue(root, createStorage({ getItem: () => null, setItem() {} }), () => busy);
  q.push("layerBreak");
  q.poke();
  assert.equal(root.shown.length, 0, "held during the attack");
  busy = false;
  q.poke();
  assert.equal(root.shown.length, 1);
  assert.equal(root.shown[0].textContent, HINTS.layerBreak);
  q.destroy();
});

test("the reel explains the level squares when an owned item is offered, else the reroll, once each", () => {
  const seen = new Set(), has = (k) => seen.has(k);
  const owned = new Map([["daisy-zapper", 1]]);
  assert.equal(reelNote({ offers: ["rage-juice", "toxic-drool"], owned, rerolls: 0 }, has), null);
  assert.equal(reelNote({ offers: ["rage-juice", "daisy-zapper"], owned, rerolls: 2 }, has), "pip");
  seen.add("pip");
  assert.equal(reelNote({ offers: ["rage-juice", "daisy-zapper"], owned, rerolls: 2 }, has), "reroll");
  seen.add("reroll");
  assert.equal(reelNote({ offers: ["rage-juice", "daisy-zapper"], owned, rerolls: 2 }, has), null);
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

test("a hint the intro taught stays quiet in the daily run", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const store = new Map();
  const backend = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  createStorage(backend).markHint("pod"); // the intro's dive marks it in the real profile store
  const root = fakeRoot();
  const q = createHintQueue(root, createStorage(backend));
  q.push("pod");
  assert.equal(root.shown.length, 0, "the pod lesson is never hinted again");
  q.push("boss");
  assert.equal(root.shown.length, 1, "an unseen kind still shows");
  assert.equal(root.shown[0].textContent, HINTS.boss);
  q.destroy();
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
