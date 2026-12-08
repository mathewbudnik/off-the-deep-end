// The score tally on the autopsy (src/ui/tally.js, score design §3.2, S2): the ledger's lines, the personal best, and the nixie tubes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { tallyModel, nixieGlyphs, TUBES } from "../src/ui/tally.js";
import { simulateRun } from "../src/harness.js";
import { createStorage } from "../src/storage.js";

const runOf = (key, seed = 1) => { let g; simulateRun(key, "synergy", seed, { tells: true, onGame: (x) => { g = x; } }); return g.result; };
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test("the ledger's lines add up to the run's total, on real runs (a death, a clear, endless)", () => {
  for (const key of ["2026-10-01", "2026-10-03", "2026-10-05", "2026-10-07", "2026-10-21"]) {
    const r = runOf(key), m = tallyModel(r);
    assert.equal(m.rows.reduce((a, x) => a + x.points, 0), r.score.total, key);
    assert.equal(m.rows[0].label, "DEPTH");
    assert.ok(m.rows.some((x) => x.label === "KILLS" && x.detail.startsWith(String(r.stats.kills))), "kills name their count and best multiplier");
    assert.ok(m.rows.length <= 6, "six ruled lines on the ledger");
    assert.ok(m.rows.every((x) => x.points > 0 || x.label === "DEPTH" || x.label === "KILLS"), "an empty mastery line is left off");
  }
});

test("a result from before the score has no tally", () => {
  assert.equal(tallyModel({ key: "2026-10-01", stats: {} }), null);
});

test("the personal best: none on file is a first score; beating the best burns; the day's own record never counts", () => {
  const r = { key: "2026-10-05", stats: { kills: 3 }, score: { total: 5000, depths: 2, dive: 5000, combat: 0, cleanFloors: 0, events: 0, bossSpeed: 0, bestMultiplier: 1 } };
  assert.deepEqual([tallyModel(r, []).first, tallyModel(r, []).newBest], [true, false]);
  const hist = [{ key: "2026-10-01", score: 4000 }, { key: "2026-10-02", score: null }, { key: "2026-10-05", score: 5000 }];
  assert.deepEqual([tallyModel(r, hist).best, tallyModel(r, hist).newBest, tallyModel(r, hist).first], [4000, true, false]);
  assert.equal(tallyModel(r, [{ key: "2026-10-01", score: 9000 }]).newBest, false);
});

test("the dive's history keeps its score and best chain, so tomorrow's tally knows the best", () => {
  const s = createStorage(memory()), r = runOf("2026-10-05");
  s.awardDive(r);
  const h = s.history().find((x) => x.key === r.key);
  assert.equal(h.score, r.score.total);
  assert.equal(h.bestChain, r.score.bestChain);
});

test("nixie tubes: right-aligned digits with commas, unlit padding, commas dropped past eight tubes", () => {
  assert.deepEqual(nixieGlyphs(0), [-1, -1, -1, -1, -1, -1, -1, 0]);
  assert.deepEqual(nixieGlyphs(41220), [-1, -1, 4, 1, 10, 2, 2, 0]);
  assert.deepEqual(nixieGlyphs(1234567), [-1, 1, 2, 3, 4, 5, 6, 7], "1,234,567 needs nine tubes, so its commas go");
  assert.equal(nixieGlyphs(98765432).length, TUBES);
  assert.ok(nixieGlyphs(98765432).every((g) => g >= 0 && g <= 9));
});

test("the tally's shake follows the screen-shake setting (L5)", async () => {
  const { tallyShakeAmp } = await import("../src/ui/tally.js");
  assert.equal(tallyShakeAmp(50000, 0), 0); // shake off: the sheet stays still
  assert.equal(tallyShakeAmp(50000, 1), Math.min(5, Math.log10(50000) - 2));
  assert.equal(tallyShakeAmp(50000, 0.5), tallyShakeAmp(50000, 1) / 2);
  assert.equal(tallyShakeAmp(5, 1), 1); // a small total still nudges
});
