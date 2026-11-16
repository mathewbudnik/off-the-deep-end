import { test } from "node:test";
import assert from "node:assert/strict";
import { statsModel } from "../src/ui/stats.js";

test("an empty history still fills the terminal (Review Focus 1)", () => {
  const m = statsModel([], "2026-10-28", "0427");
  assert.deepEqual(m.big, { dives: "0", clearedPct: "0%", streak: "0", best: "--" });
  assert.equal(m.days.length, 28);
  assert.equal(m.specimens.length, 7); // every strain is a daily boss since M7
  assert.ok(m.specimens.every((s) => s.met === 0));
  assert.deepEqual(m.highlights, { peakAnomaly: "--", bestGun: "--", rarestFind: "--" });
  assert.equal(m.header, "DIVER 0427 · 0 DIVES ON FILE");
});

test("today's floor-4 death marks its depth row", () => {
  const h = [{ key: "2026-10-27", cleared: true, clearTime: 171, tierReached: 6, weapon: "rifle" }, { key: "2026-10-28", cleared: false, tierReached: 4, weapon: "rifle" }];
  const m = statsModel(h, "2026-10-28", "0427");
  assert.equal(m.depth.find((d) => d.today).label, "4/6");
  assert.deepEqual(m.big, { dives: "2", clearedPct: "50%", streak: "2", best: "2:51" });
  assert.equal(m.highlights.bestGun, "RIFLE · 1 OF 2 DOWN");
});

test("peak Anomaly and rarest find come from the filed anomalies", () => {
  const h = [
    { key: "2026-10-26", dive: 1, anomaly: { cls: 2, name: "Deviant", oneIn: 9, rareFact: "Found ECHO STORM (14%)." } },
    { key: "2026-10-27", dive: 14, anomaly: { cls: 4, name: "Anomaly", oneIn: 300, rareFact: "Found EVENT HORIZON (2%)." } },
  ];
  const m = statsModel(h, "2026-10-28", "0427");
  assert.equal(m.highlights.peakAnomaly, "CLASS IV · DIVE 014");
  assert.equal(m.highlights.rarestFind, "EVENT HORIZON · 2%");
});

test("depth rows speak lab depth, as every other screen: a floor-1 death has its own 1/6 row (polish P9)", () => {
  const m = statsModel([{ key: "2026-10-28", cleared: false, tierReached: 1, weapon: "dart" }], "2026-10-28", "0427");
  assert.deepEqual(m.depth.map((d) => d.label), ["1/6", "2/6", "3/6", "4/6", "5/6", "6/6", "DOWN"]);
  assert.equal(m.depth.find((d) => d.today).label, "1/6");
  assert.equal(m.depth[0].count, 1);
});

test("the deepest dive counts on past 6/6 into endless, and the Clearance line shows with a career", () => {
  const h = [{ key: "2026-10-27", cleared: true, tierReached: 6, endlessTier: 30 }, { key: "2026-10-28", cleared: false, tierReached: 3 }];
  const m = statsModel(h, "2026-10-28", "0427", { level: 10, title: "LAB TECH" });
  assert.equal(m.deepest, "6/6 +24");
  assert.equal(m.clearance, "CLEARANCE 10 · LAB TECH");
  assert.equal(statsModel([], "2026-10-28", "0427").deepest, "--");
  assert.equal(statsModel([], "2026-10-28", "0427").clearance, null);
  assert.equal(statsModel([{ key: "2026-10-28", tierReached: 4 }], "2026-10-28", "0427").deepest, "4/6");
});
