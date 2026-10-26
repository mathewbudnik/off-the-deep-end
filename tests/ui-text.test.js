import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS, getAugment } from "../src/augments.js";
import { REACTIONS } from "../src/reactions.js";
import { PALETTE } from "../src/render/palette.js";

const lab = await import("../src/ui/lab.js");
const shop = await import("../src/ui/shop.js");
const result = await import("../src/ui/result.js");
const pod = await import("../src/ui/pod.js");
const reward = await import("../src/ui/reward.js");
const { createGame } = await import("../src/game.js");
const { createStorage } = await import("../src/storage.js");
const { cardText, LAB_SECONDS, formatTime, countdown } = lab;
const { shareText } = result;

test("ui modules import in Node without touching the DOM", () => {
  assert.equal(typeof lab.showLab, "function");
  assert.equal(typeof shop.showShop, "function");
  assert.equal(typeof result.showResult, "function");
  assert.equal(typeof pod.showPodBar, "function");
  assert.equal(typeof reward.showReward, "function");
});

test("LAB_SECONDS is 20", () => assert.equal(LAB_SECONDS, 20));

test("SHOP_SECONDS is 8, CHOICE_SECONDS 5, REWARD_SECONDS 6", async () => {
  assert.equal(shop.SHOP_SECONDS, 8);
  assert.equal(reward.REWARD_SECONDS, 6);
  assert.equal((await import("../src/ui/final.js")).CHOICE_SECONDS, 5);
});

test("countdown clamps and returns frac", () => {
  assert.deepEqual(countdown(0, 0, 8), { left: 8, frac: 1 });
  assert.deepEqual(countdown(0, 4000, 8), { left: 4, frac: 0.5 });
  assert.deepEqual(countdown(0, 99999, 8), { left: 0, frac: 0 });
});

test("shopSecondsLeft counts down and clamps at 0", () => {
  const { shopSecondsLeft } = shop;
  assert.equal(shopSecondsLeft(0, 0), 8);
  assert.equal(shopSecondsLeft(0, 7001), 1);
  assert.equal(shopSecondsLeft(0, 8000), 0);
  assert.equal(shopSecondsLeft(0, 99999), 0);
});

test("formatTime gives m:ss", () => {
  assert.equal(formatTime(372), "6:12");
  assert.equal(formatTime(100), "1:40");
  assert.equal(formatTime(5.9), "0:05");
  assert.equal(formatTime(0), "0:00");
});

test("shareText for a cleared run with endless", () => {
  const build = ["prism-splitter", "pocket-boom", "needle-nose"];
  const icons = build.map((id) => getAugment(id).icon).join("");
  assert.equal(
    shareText({ key: "2026-10-24", build, tierReached: 6, cleared: true, clearTime: 372, endless: { tier: 8, bosses: 2 } }),
    `Daily Lab 2026-10-24\nBuild: ${icons}\nCleared 6:12 · Endless: tier 8, bosses beaten 2`
  );
});

test("shareText for a cleared run without endless omits it", () => {
  const t = shareText({ key: "2026-10-24", build: ["rage-juice"], tierReached: 6, cleared: true, clearTime: 372 });
  assert.ok(t.endsWith("Cleared 6:12"));
});

test("shareText handles a v1 result with overtime", () => {
  const t = shareText({ key: "2026-10-24", build: ["rage-juice"], tierReached: 6, cleared: true, clearTime: 372, overtime: 100 });
  assert.ok(t.endsWith("\nCleared 6:12"));
});

test("a v1 attempt record without v still locks the day", () => {
  const raw = new Map([["dailylab:2026-10-24", JSON.stringify({ started: true, result: { key: "2026-10-24", build: [], tierReached: 6, cleared: true, clearTime: 372, overtime: 40 } })]]);
  const backend = { getItem: (k) => raw.get(k) ?? null, setItem: (k, v) => raw.set(k, v) };
  assert.equal(createGame("2026-10-24", createStorage(backend)).state, "locked");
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

test("podBarTarget shows an open unbought pod only in live states", () => {
  const open = { state: "landed", open: true, bought: false };
  for (const st of ["fight", "endless"]) assert.equal(pod.podBarTarget(st, { pod: open }), open);
  for (const st of ["shop", "result", "finalChoice", "reward", "locked", "lab"]) assert.equal(pod.podBarTarget(st, { pod: open }), null, st);
  assert.equal(pod.podBarTarget("fight", { pod: { state: "landed", open: false, bought: false } }), null);
  assert.equal(pod.podBarTarget("fight", { pod: { state: "flying", open: true, bought: false } }), null, "null while the pod is flying");
  assert.equal(pod.podBarTarget("fight", { pod: { state: "landed", open: true, bought: true } }), null);
  assert.equal(pod.podBarTarget("fight", { pod: null }), null);
});

test("augment icon falls back to emoji when no icon asset", () => {
  assert.deepEqual(lab.iconFor("rage-juice"), { emoji: getAugment("rage-juice").icon });
  assert.deepEqual(lab.iconFor("rage-juice", () => null), { emoji: getAugment("rage-juice").icon });
  const seen = [];
  const got = lab.iconFor("rage-juice", (n) => { seen.push(n); return { img: { src: "assets/icons/icon_rage-juice.png" } }; });
  assert.deepEqual(got, { src: "assets/icons/icon_rage-juice.png" });
  assert.deepEqual(seen, ["icons/icon_rage-juice"]);
});

test("terminal CSS includes scanlines, glow and flicker", () => {
  const css = lab.TERMINAL_CSS;
  assert.match(css, /repeating-linear-gradient/);
  assert.match(css, /text-shadow:[^;]*99/);
  assert.match(css, /@keyframes dl-on/);
  assert.match(css, /animation:dl-on 180ms/);
  assert.ok(!css.includes(PALETTE.siren), "siren red is moving light only, never a solid UI colour");
});

test("art is applied through CSS variables only when its sheets are loaded", () => {
  const set = new Map(), cls = new Set();
  const root = { style: { setProperty: (k, v) => set.set(k, v) }, classList: { add: (c) => cls.add(c) } };
  lab.applyUiArt(root, () => null);
  assert.equal(set.size + cls.size, 0);
  const has = new Set(["ui/terminal_frame_9slice"]);
  lab.applyUiArt(root, (n) => (has.has(n) ? { img: { src: `assets/${n}.png` } } : null));
  assert.equal(set.get("--dl-frame"), "url(assets/ui/terminal_frame_9slice.png)");
  assert.ok(cls.has("dl-has-frame") && !cls.has("dl-has-btn"));
});

test("dev.js imports without touching the DOM", async () => {
  const dev = await import("../src/dev.js");
  assert.equal(typeof dev.showDevKit, "function");
  assert.equal(typeof dev.devBuild, "function");
});

test("devBuild presets give the right distinct counts for each stage", async () => {
  const { devBuild, DEV_PRESETS } = await import("../src/dev.js");
  const { mutationStage } = await import("../src/render/hero.js");
  assert.deepEqual(DEV_PRESETS, ["Empty", "Stage 1", "Stage 2", "Stage 3", "All mythics L3"]);
  const counts = DEV_PRESETS.slice(0, 4).map((p) => devBuild(p).size);
  assert.deepEqual(counts, [0, 3, 5, 8]);
  assert.deepEqual(counts.map(mutationStage), [0, 1, 2, 3]);
  for (const p of DEV_PRESETS) for (const [id, lvl] of devBuild(p)) {
    assert.ok(getAugment(id), id);
    assert.ok(lvl >= 1 && lvl <= 3);
  }
  assert.notEqual(devBuild("Stage 1"), devBuild("Stage 1"));
  assert.deepEqual([...devBuild("Stage 2")], [...devBuild("Stage 2")]);
});

test("devBuild 'All mythics L3' holds every mythic at level 3 and nothing else", async () => {
  const { devBuild } = await import("../src/dev.js");
  const mythics = AUGMENTS.filter((a) => a.tier === "mythic");
  const b = devBuild("All mythics L3");
  assert.equal(b.size, mythics.length);
  for (const a of mythics) assert.equal(b.get(a.id), 3);
});

test("devStart: god survives heavy damage, tier start, endless start matches the real final clear", async () => {
  const { devStart } = await import("../src/dev.js");
  const { update, spawnEnemy } = await import("../src/world.js");
  const mk = () => createGame("2026-03-01", createStorage());
  const g1 = mk(), w1 = devStart(g1, { build: new Map(), tier: 1, god: true });
  for (let i = 0; i < 6; i++) { const id = spawnEnemy(w1, "swarmer", 1, 1e6).id; const e = w1.enemies.find((x) => x.id === id); e.x = w1.player.x; e.y = w1.player.y; }
  for (let i = 0; i < 180; i++) update(w1, 1 / 60, { x: 0, y: 0 });
  assert.equal(w1.state, "fight");
  assert.ok(w1.player.hp > 0);
  const g2 = mk(), w2 = devStart(g2, { build: new Map(), tier: 5 });
  assert.equal(w2.tier, 5);
  assert.equal(g2.state, "fight");
  const g3 = mk(), w3 = devStart(g3, { build: new Map(), tier: 9 });
  assert.equal(g3.state, "endless");
  assert.equal(w3.endless, true);
  assert.equal(w3.bossesBeaten, 1);
  assert.equal(w3.clearTime, w3.runTime);
});
