import { test } from "node:test";
import assert from "node:assert/strict";
import { anomalyFor, buildCore, buildSignature, buildTable, foundByPct, loadRarity, CLASS_NAMES } from "../src/rarity.js";
import { simulateRun } from "../src/harness.js";

const table = { key: "k", n: 999, builds: { "a+b": 900 }, firstPicks: { a: 900 }, reactions: { pinball: 4 } };

test("buildSignature ignores order and repeats", () => {
  assert.equal(buildSignature(["b", "a", "b"]), "a+b");
  assert.equal(buildSignature([]), "");
});

test("buildCore keeps the 3 most-invested ids, ties by id", () => {
  assert.deepEqual(buildCore({ d: 1, c: 3, a: 2, b: 2, e: 1 }), ["a", "b", "c"]);
  assert.deepEqual(buildCore({ x: 1 }), ["x"]);
});

test("anomalyFor uses the build core when levels are known", () => {
  const t = { key: "k", n: 99, builds: { "a+b+c": 50 }, firstPicks: { a: 50 }, reactions: {} };
  const r = { build: ["a", "b", "c", "z"], firstPick: "a", reactionIds: [], stats: { levels: { a: 3, b: 2, c: 2, z: 1 } } };
  assert.equal(anomalyFor(r, t).cls, 1);
});

test("anomalyFor classes by rarest feature", () => {
  const common = anomalyFor({ build: ["b", "a"], firstPick: "a", reactionIds: [] }, table);
  assert.equal(common.cls, 1);
  assert.equal(common.name, "Baseline");
  const rare = anomalyFor({ build: ["b", "a"], firstPick: "a", reactionIds: ["pinball"] }, table);
  assert.equal(rare.cls, 4);
  assert.equal(rare.oneIn, 200);
  assert.equal(rare.name, CLASS_NAMES[3]);
  const unseen = anomalyFor({ build: ["a"], firstPick: "a", reactionIds: ["nova"] }, table);
  assert.equal(unseen.cls, 5);
});

test("old results without firstPick or reactionIds still score", () => {
  const a = anomalyFor({ build: ["b", "a"] }, table);
  assert.equal(a.cls, 1);
});

test("a rare build's fact does not repeat the 1-in-N count", () => {
  const a = anomalyFor({ build: ["q"], firstPick: "a", reactionIds: [] }, table);
  assert.ok(!a.rareFact.includes(String(a.oneIn)));
});

test("no table, no anomaly", () => assert.equal(anomalyFor({ build: [], reactionIds: [] }, null), null));

test("foundByPct", () => {
  assert.equal(foundByPct("pinball", table), 0.4);
  assert.equal(foundByPct("nova", table), 0);
  assert.equal(foundByPct("pinball", null), null);
});

test("loadRarity returns null on 404 or throw", async () => {
  assert.equal(await loadRarity("2026-10-28", async () => ({ ok: false })), null);
  assert.equal(await loadRarity("2026-10-28", async () => { throw new Error("offline"); }), null);
  const t = await loadRarity("2026-10-28", async () => ({ ok: true, json: async () => table }));
  assert.equal(t.n, 999);
});

test("simulateRun reports reactions, first pick and build ids", () => {
  const r = simulateRun("2026-10-28", "synergy", 0);
  assert.ok(Array.isArray(r.reactionIds));
  assert.ok(Array.isArray(r.buildIds));
  assert.equal(typeof r.firstPick, "string");
});

test("buildTable is deterministic for a key", () => {
  const runs = () => [0, 1, 2].map((s) => simulateRun("2026-10-28", ["synergy", "firstCard", "random"][s], s));
  const a = buildTable("2026-10-28", runs()), b = buildTable("2026-10-28", runs());
  assert.deepEqual(a, b);
  assert.equal(a.n, 3);
  assert.equal(Object.values(a.builds).reduce((x, y) => x + y, 0), 3);
});

test("a late table only rebuilds screens that show rarity (review: Important 3)", async () => {
  const { RARITY_VIEWS } = await import("../src/rarity.js");
  assert.ok(RARITY_VIEWS.has("home") && RARITY_VIEWS.has("report"));
  for (const v of ["intake", "howto", "stats", "archive"]) assert.ok(!RARITY_VIEWS.has(v), v);
});
