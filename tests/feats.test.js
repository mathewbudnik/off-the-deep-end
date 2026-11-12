import { test } from "node:test";
import assert from "node:assert/strict";
import { FEATS, RANK_TITLES, featsFor, featBoard, featTitle, rankTitle, RUSH_SECONDS, DEEP_END_TIER, CATALYST_REACTIONS } from "../src/feats.js";
import { AUGMENTS } from "../src/augments.js";
import { REACTIONS } from "../src/reactions.js";
import { BOSS_LAYERS } from "../src/bosses.js";
import { WEAPON_IDS } from "../src/shots.js";
import { createStorage } from "../src/storage.js";

const clear = (o = {}) => ({ key: "2026-10-24", tierReached: 6, cleared: true, clearTime: 205, layersBroken: 3, cracked: [2, null, 6], eventsWon: 0,
  build: ["rage-juice", "daisy-zapper", "pocket-boom", "smoldering-spit", "toxic-drool", "frostbite-fang"], reactionIds: [], stats: { dashes: 12, heartsLost: 3, weapon: "pistol" }, ...o });
const got = (r, h = [], d = []) => new Set(featsFor(r, h, d));
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const day = (n) => new Date(Date.UTC(2026, 8, n)).toISOString().slice(0, 10); // 2026-09-01 + n - 1

test("rank titles follow the level track", () => {
  assert.deepEqual([1, 4, 5, 9, 10, 20, 34, 35, 50].map(rankTitle), ["INTERN", "INTERN", "LAB TECH", "LAB TECH", "FIELD DIVER", "SENIOR DIVER", "SENIOR DIVER", "CONTAINMENT LEAD", "CHIEF OF THE DEEP"]);
  assert.equal(RANK_TITLES.length, 6);
});

test("19 feats, unique ids and titles", () => {
  assert.equal(FEATS.length, 19);
  assert.equal(new Set(FEATS.map((f) => f.id)).size, 19);
  assert.equal(new Set(FEATS.map((f) => f.title)).size, 19);
  assert.equal(featTitle("steady-hands"), "STEADY HANDS");
});

test("a plain clear earns ON FILE and nothing else; a death earns nothing", () => {
  assert.deepEqual([...got(clear())], ["first-file"]);
  assert.deepEqual([...got(clear({ cleared: false, tierReached: 4, clearTime: null }))], []);
});

// Each single-dive feat: one result that earns it and the nearest one that doesn't.
const CASES = [
  ["steady-hands", clear({ stats: { dashes: 0, heartsLost: 3 } }), clear({ stats: { dashes: 1, heartsLost: 3 } })],
  ["untouched", clear({ stats: { dashes: 9, heartsLost: 0 } }), clear({ stats: { dashes: 9, heartsLost: 1 } })],
  ["by-the-book", clear({ cracked: [2, 4, 6] }), clear({ cracked: [2, 4, null] })],
  ["purist", clear({ build: ["rage-juice", "daisy-zapper", "needle-nose", "barnacle-orbit"] }), clear({ build: ["rage-juice", "daisy-zapper", "needle-nose", "pocket-boom"] })],
  ["minimalist", clear({ build: ["rage-juice", "daisy-zapper", "pocket-boom", "toxic-drool", "lucky-tooth"] }), clear()],
  ["chain-reaction", clear({ cleared: false, reactionIds: Array.from({ length: CATALYST_REACTIONS }, (_, i) => "r" + i) }), clear({ reactionIds: Array.from({ length: CATALYST_REACTIONS - 1 }, (_, i) => "r" + i) })],
  ["deep-end", clear({ endless: { tier: DEEP_END_TIER } }), clear({ endless: { tier: DEEP_END_TIER - 1 } })],
  ["speed-file", clear({ clearTime: RUSH_SECONDS - 0.1 }), clear({ clearTime: RUSH_SECONDS })],
];
for (const [id, yes, no] of CASES) test(`${id}: earned and not earned`, () => {
  assert.ok(got(yes).has(id), "earned");
  assert.ok(!got(no).has(id), "not earned");
});

test("the dash and heart feats need a clear, and an old record without stats never earns them", () => {
  assert.ok(!got(clear({ cleared: false, stats: { dashes: 0, heartsLost: 0 } })).has("steady-hands"));
  const old = clear(); delete old.stats; delete old.cracked;
  assert.deepEqual([...got(old)], ["first-file"]);
});

test("purist needs three items of the element; two is not a build", () => {
  assert.ok(!got(clear({ build: ["rage-juice", "lucky-tooth", "daisy-zapper", "needle-nose"] })).has("purist"));
});

test("streak feats: 7 days for REGULAR, 30 for FIXTURE, and a gap resets them", () => {
  const hist = (n) => Array.from({ length: n }, (_, i) => ({ key: day(i + 1) }));
  assert.ok(!got({ key: day(6) }, hist(6)).has("regular"));
  assert.ok(got({ key: day(7) }, hist(7)).has("regular"));
  assert.ok(!got({ key: day(29) }, hist(29)).has("fixture"));
  assert.ok(got({ key: day(30) }, hist(30)).has("fixture"));
  assert.ok(!got({ key: day(9) }, hist(9).filter((h) => h.key !== day(5))).has("regular"));
});

test("a strain feat needs 5 kills of that strain, the fifth on this dive", () => {
  const vector = ["2026-10-03", "2026-10-10", "2026-10-17", "2026-10-24", "2026-10-31"].map((key) => ({ key, cleared: true }));
  assert.ok(got(clear({ key: "2026-10-31" }), vector).has("strain-vector"));
  assert.ok(!got(clear({ key: "2026-10-24" }), vector.slice(0, 4)).has("strain-vector"));
  assert.ok(!got(clear({ key: "2026-10-31", cleared: false }), vector).has("strain-vector"), "a death on its day earns nothing");
  assert.ok(!got(clear({ key: "2026-10-31" }), vector).has("strain-sentinel"));
});

test("archivist: every reaction, offered item, strain and gun found; retired items aren't needed", () => {
  const all = [...REACTIONS.map((r) => ["reaction", r.id]), ...AUGMENTS.filter((a) => !a.retired).map((a) => ["mutation", a.id]),
    ...Object.keys(BOSS_LAYERS).map((s) => ["specimen", s]), ...WEAPON_IDS.map((g) => ["gun", g])].map(([kind, id]) => ({ kind, id }));
  assert.ok(got(clear(), [], all).has("archivist"));
  assert.ok(!got(clear(), [], all.slice(1)).has("archivist"));
});

test("the feat board leaks nothing about an unearned feat", () => {
  const rows = featBoard({ "steady-hands": "2026-10-24" });
  assert.equal(rows.length, 19);
  assert.deepEqual(rows.filter((r) => r.earned), [{ earned: true, id: "steady-hands", title: "STEADY HANDS", day: "2026-10-24" }]);
  for (const r of rows.filter((x) => !x.earned)) assert.deepEqual(r, { earned: false, title: "?" });
});

test("storage: a feat is recorded once, on its day; a reopened file shows it again; a reset takes it back", () => {
  const backend = memory(), s = createStorage(backend);
  const d = clear({ stats: { dashes: 0, heartsLost: 2, weapon: "pistol" } });
  const first = s.awardDive(d);
  assert.deepEqual(first.feats.map((f) => f.title).sort(), ["ON FILE", "STEADY HANDS"]);
  assert.deepEqual(createStorage(backend).awardDive(d).feats.map((f) => f.id).sort(), ["first-file", "steady-hands"]);
  const next = s.awardDive(clear({ key: "2026-10-25", stats: { dashes: 0, heartsLost: 2, weapon: "pistol" } }));
  assert.deepEqual(next.feats, [], "already recorded: not announced again");
  assert.equal(s.getCareer().feats["steady-hands"], "2026-10-24");
  s.startAttempt("2026-10-25"); s.clearAttempt("2026-10-25");
  assert.equal(s.getCareer().feats["steady-hands"], "2026-10-24", "another day's reset leaves it");
  s.clearAttempt("2026-10-24");
  assert.equal(s.getCareer().feats["steady-hands"], undefined);
});

test("storage: old history earns its feats on first load, and crossing into a rank title is announced", () => {
  const backend = memory(), old = createStorage(backend);
  for (let i = 1; i <= 8; i++) old.recordDive({ key: day(i), tierReached: 6, cleared: true, clearTime: 210, layersBroken: 3, build: ["rage-juice", "a", "b", "c", "d", "e"], reactionIds: [] });
  const s = createStorage(backend), c = s.getCareer();
  assert.equal(c.feats["first-file"], day(1));
  assert.equal(c.feats.regular, day(7));
  assert.equal(c.rankTitle, "LAB TECH"); // 8 x 155 = 1240: level 8
  const a = s.awardDive({ key: day(9), tierReached: 6, cleared: true, clearTime: 210, layersBroken: 3, eventsWon: 3, build: ["rage-juice", "a", "b", "c", "d", "e"], reactionIds: [], stats: { dashes: 5, heartsLost: 1 } });
  assert.deepEqual(a.feats, []);
  assert.equal(a.rankTitle, null);
  let total = c.total + a.receipt.total, k = 10, last = a;
  while (total < 1800) { last = s.awardDive({ key: day(k++), tierReached: 6, cleared: true, clearTime: 210, layersBroken: 3, build: [], reactionIds: [], stats: { dashes: 5, heartsLost: 1 } }); total += last.receipt.total; }
  assert.equal(last.rankTitle, "FIELD DIVER");
});
