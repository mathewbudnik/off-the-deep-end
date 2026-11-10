import { test } from "node:test";
import assert from "node:assert/strict";
import { clearanceFor, levelFor, totalForLevel, MAX_LEVEL } from "../src/career.js";
import { createStorage } from "../src/storage.js";
import { simulateRun } from "../src/harness.js";
import { createGame } from "../src/game.js";
import { FINAL_TIER } from "../src/waves.js";

const line = (r, id) => r.lines.find((l) => l.id === id);
const dive = (o = {}) => ({ key: "2026-11-10", tierReached: 4, cleared: false, layersBroken: 0, eventsWon: 0, build: [], reactionIds: [], stats: { weapon: null }, ...o });
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test("each receipt line pays what the design says", () => {
  assert.equal(clearanceFor(dive({ tierReached: 2 })).total, 20, "a floor-2 death");
  const clear = clearanceFor(dive({ tierReached: 6, cleared: true, layersBroken: 3, eventsWon: 2, clearTime: 200 }));
  assert.deepEqual(clear.lines.map((l) => [l.id, l.points]), [["depth", 60], ["layers", 45], ["clear", 50], ["events", 20], ["endless", 0], ["archive", 0], ["streak", 0]]);
  assert.equal(clear.total, 175);
  assert.equal(line(clearanceFor(dive(), { newEntries: 2 }), "archive").points, 50);
});

test("depth stops at the boss floor; endless pays 5 a floor up to 50", () => {
  assert.equal(line(clearanceFor(dive({ tierReached: 14, endless: { tier: 14 } })), "depth").points, 10 * FINAL_TIER);
  assert.equal(line(clearanceFor(dive({ tierReached: 9, endless: { tier: 9 } })), "endless").points, 15);
  assert.equal(line(clearanceFor(dive({ tierReached: 30, endless: { tier: 30 } })), "endless").points, 50);
});

test("the streak adds 2% a day, capped at 20%, on the rest of the receipt", () => {
  const r = clearanceFor(dive({ eventsWon: 1 }), { streak: 6, newEntries: 1 }); // the design's example: 40 + 10 + 25 = 75, +12% = 9
  assert.equal(line(r, "streak").points, 9);
  assert.equal(r.total, 84);
  assert.equal(line(clearanceFor(dive({ tierReached: 5 }), { streak: 40 }), "streak").points, 10);
  assert.equal(line(clearanceFor(dive(), { streak: 0 }), "streak").points, 0);
});

test("the level curve matches the design table", () => {
  for (const [level, total] of [[1, 0], [2, 100], [5, 550], [10, 1800], [20, 6175], [35, 17425], [50, 34300]]) {
    assert.equal(totalForLevel(level), total);
    assert.equal(levelFor(total).level, level);
    if (level > 1) assert.equal(levelFor(total - 1).level, level - 1);
  }
  assert.deepEqual(levelFor(1087), { level: 7, into: 112, need: 250 });
  assert.deepEqual(levelFor(40000), { level: MAX_LEVEL, into: 5700, need: null });
});

test("a dive is paid once per day key, and the storage survives a reload", () => {
  const backend = memory(), s = createStorage(backend);
  const d = dive({ tierReached: 6, cleared: true, layersBroken: 3, clearTime: 200, build: ["rage-juice"], stats: { weapon: "pistol" } });
  const first = s.awardDive(d);
  assert.equal(first.awarded, true);
  assert.equal(first.receipt.total, s.getCareer().total);
  assert.ok(line(first.receipt, "archive").count >= 3, "its item, specimen and gun are new");
  const again = createStorage(backend).awardDive(d);
  assert.equal(again.awarded, false);
  assert.deepEqual(again.receipt, first.receipt, "a reopened result shows the same receipt");
  assert.equal(createStorage(backend).getCareer().total, first.receipt.total);
  assert.deepEqual(again.before, again.after);
});

test("consecutive days build the streak line", () => {
  const s = createStorage(memory());
  s.awardDive(dive({ key: "2026-11-08" }));
  s.awardDive(dive({ key: "2026-11-09" }));
  assert.equal(line(s.awardDive(dive({ key: "2026-11-10" })).receipt, "streak").count, 3);
});

test("a 30-day history from before the career is scored once, with no streak line", () => {
  const backend = memory(), old = createStorage(backend);
  for (let d = 1; d <= 30; d++) old.recordDive(dive({ key: `2026-10-${String(d).padStart(2, "0")}`, tierReached: 3 }));
  const s = createStorage(backend);
  assert.equal(s.getCareer().total, 30 * 30); // 3 floors each; old records hold no events, and no discoveries were logged
  assert.equal(s.getCareer().total, 900, "a second read adds nothing");
  const today = s.awardDive(dive({ key: "2026-10-31", tierReached: 3 }));
  assert.equal(today.before.level, levelFor(900).level);
  assert.equal(s.getCareer().total, 900 + today.receipt.total);
  assert.equal(line(today.receipt, "streak").count, 31, "today's dive still gets its streak");
});

test("a playtest reset takes the day's award back", () => {
  const s = createStorage(memory());
  const first = s.awardDive(dive({ key: "2026-11-09" })).receipt.total;
  const d = dive({ key: "2026-11-10" });
  s.startAttempt(d.key); s.awardDive(d);
  s.clearAttempt(d.key);
  assert.equal(s.getCareer().total, first);
  assert.equal(s.awardDive(d).awarded, true);
});

test("a real run's result carries the fields the career reads", () => {
  const game = createGame("2026-10-24", createStorage());
  let result = null;
  simulateRun("2026-10-24", "synergy", 1, { onGame: (g) => { const step = g.step.bind(g); g.step = (...a) => { const r = step(...a); result = g.result ?? result; return r; }; } });
  assert.ok(game && result, "the run finished");
  assert.ok(Number.isInteger(result.eventsWon) && result.eventsWon >= 0);
  assert.ok(Number.isInteger(result.stats.dashes) && result.stats.dashes > 0, "the bot dashes");
  assert.ok(Number.isInteger(result.stats.heartsLost) && result.stats.heartsLost > 0, "the bot gets hit");
  assert.ok(clearanceFor(result).total >= 10);
});
