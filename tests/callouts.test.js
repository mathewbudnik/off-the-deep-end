// Viral loop V8: one callout at a time in the fight. Banners and toasts share one channel, and the canvas's beats come first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCallouts, screenBeat, screenCut } from "../src/ui/callouts.js";
import { createHintQueue, fightHints, HINT_SECONDS, TOAST_BOTTOM } from "../src/ui/hints.js";
import { createStorage } from "../src/storage.js";
import { simulateRun } from "../src/harness.js";

const fakeRoot = () => {
  const shown = [];
  return {
    shown,
    alive: () => shown.filter((e) => !e.gone),
    ownerDocument: { createElement: () => ({ style: {}, remove() { this.gone = true; } }) },
    appendChild(e) { e.gone = false; shown.push(e); },
  };
};
const banner = (id, extra = {}) => ({ key: "banner:" + id, text: id.toUpperCase(), className: "dl-banner", seconds: 1.6, stale: 4, priority: 1, ...extra });
const toast = (id, extra = {}) => ({ key: "hint:" + id, text: id, className: "dl-hint", seconds: 2.5, stale: 3, ...extra });

test("two banners never overlap: the second shows when the first is gone", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const root = fakeRoot(), ch = createCallouts(root);
  ch.push(banner("pinball")); ch.push(banner("afterburner"));
  assert.equal(root.alive().length, 1);
  assert.equal(root.alive()[0].textContent, "PINBALL");
  t.mock.timers.tick(1599);
  assert.equal(root.alive().length, 1, "the first is still up");
  t.mock.timers.tick(1);
  assert.equal(root.alive().length, 1);
  assert.equal(root.alive()[0].textContent, "AFTERBURNER");
  ch.push(banner("afterburner"));
  assert.equal(root.shown.length, 2, "the same banner is not stacked again");
  ch.destroy();
});

test("a banner goes ahead of a waiting toast, and a banner and a toast never share the screen", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const root = fakeRoot(), ch = createCallouts(root);
  ch.push(toast("pod")); ch.push(toast("boss", { stale: 10 })); ch.push(banner("pinball"));
  assert.deepEqual(root.alive().map((e) => e.textContent), ["pod"]);
  t.mock.timers.tick(2500);
  assert.deepEqual(root.alive().map((e) => e.textContent), ["PINBALL"], "the banner jumped the waiting toast");
  t.mock.timers.tick(1600);
  assert.deepEqual(root.alive().map((e) => e.textContent), ["boss"]);
  ch.destroy();
});

test("nothing new shows while held, and the wait behind a beat doesn't make a callout stale", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  let held = true;
  const root = fakeRoot(), ch = createCallouts(root, { hold: () => held });
  ch.push(toast("pod"));
  for (let i = 0; i < 10; i++) { t.mock.timers.tick(1000); ch.poke(); }
  assert.equal(root.shown.length, 0, "held for 10 s");
  held = false;
  ch.poke();
  assert.deepEqual(root.alive().map((e) => e.textContent), ["pod"], "still fresh: the 10 s were the beat's");
  ch.destroy();
});

test("a big beat takes the callout down; it shows again whole afterwards, marked seen once", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  let big = false, seen = 0;
  const root = fakeRoot(), ch = createCallouts(root, { hold: () => big, cut: () => big });
  ch.push(toast("pod", { onShow: () => seen++ }));
  t.mock.timers.tick(1000);
  big = true; ch.poke();
  assert.equal(root.alive().length, 0, "cut by the cue card");
  t.mock.timers.tick(5000); ch.poke();
  assert.equal(root.alive().length, 0);
  big = false; ch.poke();
  assert.deepEqual(root.alive().map((e) => e.textContent), ["pod"]);
  t.mock.timers.tick(2499);
  assert.equal(root.alive().length, 1, "it gets its whole 2.5 s again");
  assert.equal(seen, 1);
  ch.destroy();
});

test("screenBeat and screenCut read the world: cue cards and death cut; a boss attack and the warning hold", () => {
  const w = (o = {}) => ({ state: "fight", deathT: null, enemies: [], plan: { spawns: [] }, ...o });
  assert.equal(screenBeat(w()), false);
  assert.equal(screenBeat(null), false);
  for (const kind of ["floor", "event", "clear", "break", "kill", "entrance"]) {
    const cue = w({ state: "cue", cue: { kind, left: 1, total: 2 } });
    assert.equal(screenCut(cue), true, kind); assert.equal(screenBeat(cue), true, kind);
  }
  assert.equal(screenCut(w({ deathT: 0.2 })), true);
  const busy = w({ enemies: [{ busy: true }] });
  assert.equal(screenBeat(busy), true); assert.equal(screenCut(busy), false);
  const warning = w({ bossSpawned: false, tierT: 0.5, plan: { spawns: [{ type: "boss" }] } });
  assert.equal(screenBeat(warning), true); assert.equal(screenCut(warning), false);
});

test("the hint queue shares a channel with the banners", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const root = fakeRoot(), ch = createCallouts(root);
  const hints = createHintQueue(root, createStorage({ getItem: () => null, setItem() {} }), undefined, ch);
  ch.push(banner("pinball"));
  hints.push("pod");
  assert.deepEqual(root.alive().map((e) => e.textContent), ["PINBALL"], "the toast waits");
  t.mock.timers.tick(1600);
  assert.equal(root.alive().length, 1);
  assert.equal(root.alive()[0].className, "dl-hint");
  t.mock.timers.tick(HINT_SECONDS * 1000);
  hints.clear();
  assert.equal(root.alive().length, 0);
  ch.destroy();
});

// A whole run through the real game, wired the way main.js wires the fight: every first sighting hinted (fresh storage), every new
// reaction bannered (six in this run). At no frame are two callouts up, and none is up while the canvas has a cue card, the kill or the death.
test("a whole bot run: never two callouts at once, never one over a cue card, the kill or the death", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const root = fakeRoot(), dt = 1 / 20;
  let game = null;
  const ch = createCallouts(root, { hold: () => screenBeat(game?.world), cut: () => screenCut(game?.world) });
  const hints = createHintQueue(root, createStorage(), undefined, ch);
  let frames = 0, cutFrames = 0, overlaps = 0, overCut = 0, banners = 0;
  simulateRun("2026-11-14", "synergy", 0, {
    dt, onGame(g) {
      game = g;
      const step = g.step.bind(g);
      g.step = (d, input) => {
        step(d, input);
        t.mock.timers.tick(d * 1000);
        const w = g.world;
        if (g.state !== "fight" && g.state !== "endless") { hints.clear(); return; } // main.js: a menu clears the line
        for (const k of fightHints(w)) hints.push(k);
        for (const k of w.events.hint ?? []) hints.push(k);
        if (w.events.firstReaction) { ch.push(banner(w.events.firstReaction)); banners++; w.events.firstReaction = null; }
        ch.poke();
        frames++;
        const up = root.alive().length;
        if (up > 1) overlaps++;
        if (screenCut(w)) { cutFrames++; if (up) overCut++; }
      };
    },
  });
  ch.destroy();
  assert.ok(frames > 1000, `a real run (${frames} frames)`);
  assert.ok(root.shown.length >= 4, `callouts showed (${root.shown.length})`);
  assert.ok(cutFrames > 20, `the run had cue cards (${cutFrames} frames)`);
  assert.equal(overlaps, 0, "two callouts at once");
  assert.equal(overCut, 0, "a callout over a cue card, the kill or the death");
  assert.ok(banners >= 3, `each new reaction was bannered (${banners})`);
  assert.ok(root.shown.filter((e) => e.className === "dl-banner").length >= 2, "banners showed, one after another");
  assert.ok(root.shown.filter((e) => e.className === "dl-hint").length >= 3, "toasts showed too");
});

test("main.js routes the banner and the toasts through one channel; the toast clears the practice tag", () => {
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /const callouts = createCallouts\(document\.getElementById\("ui"\), \{ hold: \(\) => screenBeat\(game\.world\), cut: \(\) => screenCut\(game\.world\) \}\);/);
  assert.match(src, /createHintQueue\(document\.getElementById\("ui"\), storage, undefined, callouts\)/);
  assert.match(src, /callouts\.push\(\{ key: "banner:" \+ id/);
  assert.match(src, /callouts\.poke\(\)/);
  const showBanner = src.slice(src.indexOf("function showBanner"), src.indexOf("function showBanner") + 400);
  assert.doesNotMatch(showBanner, /appendChild|setTimeout/, "the banner no longer puts itself on screen");
  const tag = /bottom:calc\((\d+)px[^;]*;[^"]*font:(\d+)px/.exec(src.slice(src.indexOf("function practiceTag")));
  assert.ok(TOAST_BOTTOM > Number(tag[1]) + Number(tag[2]) + 8, "the toast sits above the PRACTICE · UNRANKED tag");
});
