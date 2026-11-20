import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS, getAugment } from "../src/augments.js";
import { REACTIONS } from "../src/reactions.js";
import { PALETTE } from "../src/render/palette.js";

const lab = await import("../src/ui/lab.js");
const result = await import("../src/ui/result.js");
const { createGame } = await import("../src/game.js");
const { createStorage } = await import("../src/storage.js");
const { cardText, formatTime, countdown } = lab;
const { shareText } = result;

test("ui modules import in Node without touching the DOM", () => {
  assert.equal(typeof lab.showLab, "function");
  assert.equal(typeof result.showResult, "function");
  assert.equal(typeof lab.showReel, "function");
});

test("the boss-down choice has no auto-continue: it waits for a tap", async () => {
  assert.equal((await import("../src/ui/final.js")).CHOICE_SECONDS, undefined);
});

test("countdown clamps and returns frac", () => {
  assert.deepEqual(countdown(0, 0, 8), { left: 8, frac: 1 });
  assert.deepEqual(countdown(0, 4000, 8), { left: 4, frac: 0.5 });
  assert.deepEqual(countdown(0, 99999, 8), { left: 0, frac: 0 });
});

test("formatTime gives m:ss", () => {
  assert.equal(formatTime(372), "6:12");
  assert.equal(formatTime(100), "1:40");
  assert.equal(formatTime(5.9), "0:05");
  assert.equal(formatTime(0), "0:00");
});

test("shareText for a cleared run with endless", () => {
  const build = ["prism-splitter", "pocket-boom", "needle-nose"];
  assert.equal(
    shareText({ key: "2026-10-24", build, tierReached: 6, cleared: true, clearTime: 372, endless: { tier: 8, bosses: 2 } }),
    "DAILY LAB #2026-10-24 · LAB DEPTH 6/6 +2\n■■■■■■  solved in 6:12\nEndless: 2 bosses beaten\ngo deeper than +2?"
  );
});

test("shareText for a cleared run without endless omits it", () => {
  const t = shareText({ key: "2026-10-24", build: ["rage-juice"], tierReached: 6, cleared: true, clearTime: 372 });
  assert.ok(!t.includes("Endless"));
});

test("shareText handles a v1 result with overtime", () => {
  const t = shareText({ key: "2026-10-24", build: ["rage-juice"], tierReached: 6, cleared: true, clearTime: 372, overtime: 100 });
  assert.ok(t.startsWith("DAILY LAB #2026-10-24 · LAB DEPTH 6/6\n■■■■■■  solved in 6:12"));
});

test("a v1 attempt record without v still locks the day", () => {
  const raw = new Map([["dailylab:2026-10-24", JSON.stringify({ started: true, result: { key: "2026-10-24", build: [], tierReached: 6, cleared: true, clearTime: 372, overtime: 40 } })]]);
  const backend = { getItem: (k) => raw.get(k) ?? null, setItem: (k, v) => raw.set(k, v) };
  assert.equal(createGame("2026-10-24", createStorage(backend)).state, "locked");
});

test("shareText for a death leads with Lab depth and shows no time", () => {
  const t = shareText({ key: "2026-10-24", build: ["rage-juice"], tierReached: 3, cleared: false });
  assert.ok(t.startsWith("DAILY LAB #2026-10-24 · LAB DEPTH 3/6\n■■■□□□  terminated\n"));
  assert.ok(t.endsWith("\nBuild: 1 item\ncan you get deeper?"), "ends on the dare (viral loop V2)");
  assert.ok(!/\d:\d\d/.test(t));
  assert.ok(!/\p{Extended_Pictographic}/u.test(t), "no emoji");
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
  assert.ok(shareText({ key: "2026-10-24", build: [], tierReached: 1, cleared: false }).includes("\nBuild: no items\n"));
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

test("augment icon falls back to emoji when no icon asset", () => {
  assert.deepEqual(lab.iconFor("rage-juice"), { emoji: getAugment("rage-juice").icon });
  assert.deepEqual(lab.iconFor("rage-juice", () => null), { emoji: getAugment("rage-juice").icon });
  assert.ok(lab.isCode(lab.iconFor("callus-patch").emoji), "a card waiting on its art falls back to its two-letter code (a placeholder tile)");
  const seen = [];
  const got = lab.iconFor("rage-juice", (n) => { seen.push(n); return { img: { src: "assets/icons/icon_rage-juice.png" } }; });
  assert.deepEqual(got, { src: "assets/icons/icon_rage-juice.png" });
  assert.deepEqual(seen, ["icons/icon_rage-juice"]);
});

test("icon tiles size from the art: whole-number scales for 24 px and 32 px icons alike", () => {
  assert.deepEqual([1, 2, 3].map((s) => lab.iconPx(24, s)), [{ img: 24, box: 32 }, { img: 48, box: 60 }, { img: 72, box: 84 }], "24 px art keeps today's tiles");
  assert.deepEqual([1, 2, 3].map((s) => lab.iconPx(32, s)), [{ img: 32, box: 40 }, { img: 64, box: 76 }, { img: 96, box: 108 }], "32 px art (item revamp) stays crisp");
  const got = lab.iconFor("rage-juice", () => ({ img: { src: "x.png" }, frameW: 32 }));
  assert.deepEqual(got, { src: "x.png", size: 32 });
});

// Card shine and motion (docs/2026-11-02-item-art-revamp.md §1, after Balatro's editions and card tilt).
test("level pips: owned levels filled, the level this pick gives marked next", () => {
  assert.deepEqual(lab.pipsFor(0), ["next", "off", "off"]);
  assert.deepEqual(lab.pipsFor(1), ["on", "next", "off"]);
  assert.deepEqual(lab.pipsFor(2), ["on", "on", "next"]);
  assert.deepEqual(lab.pipsFor(3), ["on", "on", "on"]);
});

test("a pressed card tilts toward the finger, at most MAX_TILT degrees", () => {
  const rect = { left: 0, top: 0, width: 200, height: 100 };
  assert.deepEqual(lab.tiltFor(100, 50, rect), { rx: 0, ry: 0 }, "centre: flat");
  assert.deepEqual(lab.tiltFor(200, 50, rect), { rx: 0, ry: lab.MAX_TILT }, "right edge: turns right");
  assert.deepEqual(lab.tiltFor(100, 0, rect), { rx: lab.MAX_TILT, ry: 0 }, "top edge: tips back");
  assert.deepEqual(lab.tiltFor(900, -900, rect), { rx: lab.MAX_TILT, ry: lab.MAX_TILT }, "clamped");
});

test("rarity finishes exist, calm mode stills them, and no card colour is danger yellow", () => {
  const css = lab.TERMINAL_CSS;
  for (const k of ["dl-sweep", "dl-holo", "dl-foil", ".dl-calm", ".pips"]) assert.ok(css.includes(k), k);
  assert.ok(!css.includes("#F4E04D"), "danger yellow is for attack warnings only");
});

test("terminal CSS includes scanlines, comic outline and flicker", () => {
  const css = lab.TERMINAL_CSS;
  assert.match(css, /repeating-linear-gradient/);
  assert.match(css, /-webkit-text-stroke:2px var\(--ink\)/);
  assert.match(css, /text-shadow:2px 2px 0 var\(--ink\)/);
  assert.ok(!/text-shadow:[^;]*\d+px \d+px [1-9]\d*px/.test(css), "no blurred glow shadows");
  assert.ok(css.includes("VT323") && css.includes("Jersey 10"), "reading text in VT323, titles and buttons in Jersey 10");
  assert.match(css, /font-variant-ligatures:none/);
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

test("devStart: a picked boss and gun replace the day's, then Day's boss puts the day's back", async () => {
  const { devStart } = await import("../src/dev.js");
  const { spawnEnemy, bossStrain } = await import("../src/world.js");
  const { bossForDay, MUTATIONS } = await import("../src/bosses.js");
  const day = bossForDay("2026-03-01");
  const g = createGame("2026-03-01", createStorage()), w = devStart(g, { build: new Map(), boss: "vector", weapon: "shotgun" });
  try {
    assert.notEqual(day, "vector");
    assert.equal(bossStrain(w), "vector");
    assert.equal(w.weapon, "shotgun");
    const id = spawnEnemy(w, "boss", 1, 1).id, e = w.enemies.find((x) => x.id === id);
    assert.equal(e.boss.strainId, "vector");
    assert.ok(MUTATIONS.vector.includes(e.boss.mutation), "the mutation is one of the picked boss's");
    devStart(createGame("2026-03-01", createStorage()), { build: new Map() });
    assert.equal(bossForDay("2026-03-01"), day);
  } finally { devStart(createGame("2026-03-01", createStorage()), { build: new Map() }); }
});

test("DOM titles clear the mute button (44px side padding)", () => {
  assert.match(lab.TERMINAL_CSS, /\.dl-title\{[^}]*padding:0 44px/);
});

test("a shared file carries the page's link on a deployed host, and none on a local one", async () => {
  const { withLink } = await import("../src/ui/result.js");
  const live = { protocol: "https:", hostname: "daily-lab.pages.dev", origin: "https://daily-lab.pages.dev", pathname: "/" };
  assert.equal(withLink("DAILY LAB #20", live), "DAILY LAB #20\nhttps://daily-lab.pages.dev/");
  assert.equal(withLink("t", { ...live, pathname: "/play/", search: "?practice=2005-06-13" }), "t\nhttps://daily-lab.pages.dev/play/", "never the query: a practice or dev link is not the daily");
  assert.equal(withLink("t", { protocol: "http:", hostname: "localhost", origin: "http://localhost:8790", pathname: "/" }), "t");
  assert.equal(withLink("t", { protocol: "https:", hostname: "localhost", origin: "https://localhost", pathname: "/" }), "t");
  assert.equal(withLink("t", undefined), "t");
});
