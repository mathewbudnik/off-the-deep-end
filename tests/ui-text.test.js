import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS, getAugment } from "../src/augments.js";
import { REACTIONS } from "../src/reactions.js";

const lab = await import("../src/ui/lab.js");
const shop = await import("../src/ui/shop.js");
const result = await import("../src/ui/result.js");
const { cardText, LAB_SECONDS, formatTime } = lab;
const { shareText } = result;

test("ui modules import in Node without touching the DOM", () => {
  assert.equal(typeof lab.showLab, "function");
  assert.equal(typeof shop.showShop, "function");
  assert.equal(typeof result.showResult, "function");
});

test("LAB_SECONDS is 40", () => assert.equal(LAB_SECONDS, 40));

test("SHOP_SECONDS is 15", () => assert.equal(shop.SHOP_SECONDS, 15));

test("shopSecondsLeft counts down and clamps at 0", () => {
  const { shopSecondsLeft } = shop;
  assert.equal(shopSecondsLeft(0, 0), 15);
  assert.equal(shopSecondsLeft(0, 14001), 1);
  assert.equal(shopSecondsLeft(0, 15000), 0);
  assert.equal(shopSecondsLeft(0, 99999), 0);
});

test("formatTime gives m:ss", () => {
  assert.equal(formatTime(372), "6:12");
  assert.equal(formatTime(100), "1:40");
  assert.equal(formatTime(5.9), "0:05");
  assert.equal(formatTime(0), "0:00");
});

test("shareText for a cleared run with overtime", () => {
  const build = ["prism-splitter", "pocket-boom", "needle-nose"];
  const icons = build.map((id) => getAugment(id).icon).join("");
  assert.equal(
    shareText({ key: "2026-10-24", build, tierReached: 6, cleared: true, clearTime: 372, overtime: 100 }),
    `Daily Lab 2026-10-24\nBuild: ${icons}\nCleared 6:12 · overtime 1:40`
  );
});

test("shareText for a cleared run without overtime omits it", () => {
  const t = shareText({ key: "2026-10-24", build: ["rage-juice"], tierReached: 6, cleared: true, clearTime: 372 });
  assert.ok(t.endsWith("Cleared 6:12"));
});

test("shareText for a death shows the tier and no time", () => {
  const t = shareText({ key: "2026-10-24", build: ["rage-juice"], tierReached: 3, cleared: false });
  assert.ok(t.endsWith("\nTier 3"));
  assert.ok(!/\d:\d\d/.test(t));
});

test("cardText has own name and line, never another augment or a reaction name", () => {
  const names = AUGMENTS.map((a) => a.name);
  for (const a of AUGMENTS) {
    const text = cardText(a.id);
    assert.ok(text.includes(a.name) && text.includes(a.line), a.id);
    for (const n of names) if (n !== a.name) assert.ok(!text.toLowerCase().includes(n.toLowerCase()), `${a.id} mentions ${n}`);
    for (const r of REACTIONS) assert.ok(!text.toLowerCase().includes(r.name.toLowerCase()), `${a.id} mentions ${r.name}`);
  }
});

test("shareText with an empty build says (none)", () => {
  assert.ok(shareText({ key: "2026-10-24", build: [], tierReached: 1, cleared: false }).includes("Build: (none)\n"));
});

test("defaultShare: cancel is silent, errors fall back to the clipboard, total failure is reported", async () => {
  const set = (nav) => Object.defineProperty(globalThis, "navigator", { value: nav, configurable: true });
  const { defaultShare } = result;
  set({ share: async () => { throw Object.assign(new Error("x"), { name: "AbortError" }); } });
  assert.equal(await defaultShare("t"), "cancelled");
  let copied = null;
  set({ share: async () => { throw new Error("nope"); }, clipboard: { writeText: async (t) => { copied = t; } } });
  assert.equal(await defaultShare("t"), "copied");
  assert.equal(copied, "t");
  set({ clipboard: { writeText: async () => { throw new Error("denied"); } } }); // no document in Node: execCommand path fails too
  assert.equal(await defaultShare("t"), "failed");
});
