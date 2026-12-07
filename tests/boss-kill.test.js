// Boss-to-ending design §3, beats 4 and 5: the kill's moment, its sound and the choice that follows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { killBeat } from "../src/render/draw.js";
import { soundCues } from "../src/audio.js";
import { RECIPES } from "../src/sound/recipes.js";
import { KILL_SECONDS } from "../src/world.js";

const at = (k) => ({ state: "cue", cue: { kind: "kill", total: KILL_SECONDS, left: KILL_SECONDS * (1 - k) }, bossFall: { x: 0, y: 0, radius: 30 }, enemies: [], player: { hp: 3, level: 1 } });

test("the kill beat runs freeze, then cracks, then the burst, then the stamp", () => {
  assert.equal(killBeat({ state: "fight", cue: null }), null);
  assert.equal(killBeat({ state: "cue", cue: { kind: "clear", total: 1, left: 1 } }), null);
  const order = [0.05, 0.3, 0.55, 0.9].map((k) => killBeat(at(k)).phase);
  assert.deepEqual(order, ["freeze", "crack", "burst", "stamp"]);
  assert.ok(killBeat(at(0.3)).body, "the boss still stands while it cracks");
  assert.ok(!killBeat(at(0.9)).body, "gone after the burst");
  assert.ok(killBeat(at(0.99)).stamp > 0.9, "the stamp holds to the end, under the choice");
});

test("the kill beat has its own sound, once, as it starts", () => {
  assert.equal(typeof RECIPES["cue.kill"], "function");
  const memo = {};
  assert.deepEqual(soundCues(memo, at(0), 0), ["kill"]);
  assert.deepEqual(soundCues(memo, at(0.5), 1), []);
});

test("the choice reads as the win: NEUTRALISED, the clear time, DIVE DEEPER and FILE THE REPORT", async (t) => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "document");
  class El { constructor(tag) { this.tagName = tag; this.children = []; this.style = {}; this.className = ""; this.listeners = {}; this.text = ""; this.classList = { toggle() {} }; }
    set textContent(v) { this.text = String(v); } get textContent() { return this.text + this.children.map((c) => c.textContent).join(" "); }
    appendChild(c) { this.children.push(c); return c; } append(...cs) { cs.forEach((c) => this.appendChild(c)); }
    remove() {} setAttribute() {} addEventListener(type, fn) { this.listeners[type] = fn; } }
  globalThis.document = { head: new El("head"), getElementById: () => null, createElement: (x) => new El(x), createElementNS: (_n, x) => new El(x) };
  t.after(() => { if (prev) Object.defineProperty(globalThis, "document", prev); else delete globalThis.document; });
  let frames = 0;
  const raf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => ++frames;
  t.after(() => { globalThis.requestAnimationFrame = raf; });
  const { showFinalChoice } = await import("../src/ui/final.js");
  const root = new El("main");
  let chose = null;
  const v = showFinalChoice(root, (c) => { chose = c; }, { time: 252 });
  assert.equal(frames, 0, "no countdown runs: the choice waits for a tap");
  assert.equal(chose, null);
  const text = root.textContent;
  for (const s of ["NEUTRALISED", "4:12", "DIVE DEEPER", "FILE THE REPORT"]) assert.match(text, new RegExp(s));
  const all = (e) => [e, ...e.children.flatMap(all)];
  all(root).find((e) => e.tagName === "button" && e.text === "FILE THE REPORT").listeners.click();
  assert.equal(chose, false);
  v.destroy();
});

// Design §7.2: a loss gets the kill beat mirrored. TERMINATED lands after a beat of silence and holds into the report.
test("the death beat stamps TERMINATED after the sink and holds it to the report", async () => {
  const { deathStamp } = await import("../src/render/draw.js");
  const { DEATH_STAMP_AT } = await import("../src/render/hero.js");
  const { DEATH_SECONDS } = await import("../src/game.js");
  assert.equal(deathStamp({ deathT: null }), null, "not dying");
  assert.equal(deathStamp({ deathT: DEATH_STAMP_AT - 0.01 }), null, "silence first");
  assert.ok(deathStamp({ deathT: DEATH_STAMP_AT + 0.1 }) > 0);
  assert.equal(deathStamp({ deathT: DEATH_STAMP_AT + 0.2 }), 1, "landed");
  assert.ok(DEATH_SECONDS - DEATH_STAMP_AT >= 0.8, "it reads for a while before the report");
});

test("the intro dies to black with no stamp; the daily run keeps its stamp and gets no fade", async () => {
  const { deathStamp, introDeathFade } = await import("../src/render/draw.js");
  const { DEATH_STAMP_AT } = await import("../src/render/hero.js");
  const { DEATH_SECONDS } = await import("../src/game.js");
  const intro = (deathT) => ({ intro: true, deathT });
  assert.equal(deathStamp(intro(DEATH_STAMP_AT + 0.5)), null, "no stamp in the intro");
  assert.equal(introDeathFade(intro(0)), 0);
  assert.equal(introDeathFade(intro(DEATH_SECONDS / 2)), 0.5);
  assert.equal(introDeathFade(intro(DEATH_SECONDS)), 1, "full black by the report");
  assert.equal(introDeathFade({ intro: true, deathT: null }), null);
  const daily = (deathT) => ({ deathT });
  assert.ok(deathStamp(daily(DEATH_STAMP_AT + 0.5)) > 0, "the daily stamp is unchanged");
  assert.equal(introDeathFade(daily(1)), null, "no fade in the daily run");
});
