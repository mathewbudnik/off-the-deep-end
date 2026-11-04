import { test } from "node:test";
import assert from "node:assert/strict";
import { bursts, cadence, deadAir, escalation, gaps, novelty, rewardMoments } from "../tools/hook_report.mjs";

// A 30 s run, checked by hand:
//   t 0      enemy swarmer (novelty only)
//   t 1.0-1.4  kills at 1.0, 1.2, 1.4 -> a multi-kill at 1.4 (3 within 0.5 s); 1.0 + 1.2 + 1.4 also make 1.4 the window's end
//   t 1.5    level (within 0.5 s of 1.4 -> merged into that beat)
//   t 5      pod lands
//   t 6      pick (pod)
//   t 7.0-7.8  crits at 7.0, 7.2, 7.8 -> no burst (7.0 is out of the window by 7.8; only 2 within any 0.5 s)
//   t 9      proc blast:blast (first) ; t 9.4 proc blast:blast again (not first, ignored)
//   t 10     enemy runner (novelty only)
//   t 12     word VULNERABLE:plating
//   t 20.0-20.3  kills at 20.0, 20.1, 20.2, 20.3 -> burst at 20.2, the window empties, 20.3 alone is no burst
//   t 28     hint (dead air only)
// Reward moments: 1.4, 5, 6, 9, 12, 20.2 -> gaps from 0 to 30: 1.4, 3.6, 1, 3, 3, 8.2, 9.8 -> median 3, longest 9.8 (starts at 20.2).
const tl = [
  { t: 0, kind: "enemy", key: "swarmer" },
  { t: 1.0, kind: "kill", tier: 1 }, { t: 1.2, kind: "kill", tier: 1 }, { t: 1.4, kind: "kill", tier: 1 },
  { t: 1.5, kind: "level" },
  { t: 5, kind: "pod" }, { t: 6, kind: "pick", source: "pod" },
  { t: 7.0, kind: "crit" }, { t: 7.2, kind: "crit" }, { t: 7.8, kind: "crit" },
  { t: 9, kind: "proc", key: "blast:blast" }, { t: 9.4, kind: "proc", key: "blast:blast" },
  { t: 10, kind: "enemy", key: "runner" },
  { t: 12, kind: "word", key: "VULNERABLE:plating" },
  { t: 20.0, kind: "kill", tier: 5 }, { t: 20.1, kind: "kill", tier: 5 }, { t: 20.2, kind: "kill", tier: 5 }, { t: 20.3, kind: "kill", tier: 5 },
  { t: 28, kind: "hint", key: "event:hunt" },
];
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const closeAll = (a, b) => { assert.equal(a.length, b.length, `${a} vs ${b}`); a.forEach((x, i) => close(x, b[i])); };

test("bursts need 3 within 0.5 s and empty the window after each", () => {
  closeAll(bursts([1.0, 1.2, 1.4]), [1.4]);
  assert.deepEqual(bursts([7.0, 7.2, 7.8]), []);
  closeAll(bursts([20.0, 20.1, 20.2, 20.3]), [20.2]);
  closeAll(bursts([0, 0.1, 0.2, 0.3, 0.4, 0.45]), [0.2, 0.45]);
});

test("reward moments merge within 0.5 s and count only first procs", () => {
  closeAll(rewardMoments(tl), [1.4, 5, 6, 9, 12, 20.2]);
});

test("gaps count from the start and up to the end", () => {
  closeAll(gaps([2, 5], 0, 10), [2, 3, 5]);
  closeAll(gaps([], 0, 4), [4]);
});

test("cadence: median and longest gap by hand", () => {
  const c = cadence(tl, 30);
  assert.equal(c.moments, 6);
  closeAll(c.gaps, [1.4, 3.6, 1, 3, 3, 8.2, 9.8]);
  close(c.median, 3);
  close(c.longest, 9.8);
  close(c.longestAt, 20.2);
});

test("dead air ignores crits: longest is 12 -> 20.0", () => {
  // timeline times without crits: 0, 1.0, 1.2, 1.4, 1.5, 5, 6, 9, 9.4, 10, 12, 20.0 .. 20.3, 28, end 30 -> longest 8 (12 -> 20)
  close(deadAir(tl, 30), 8);
});

test("escalation: kills per second on depth 5 over depth 1", () => {
  // depth 1: 3 kills in 10 s = 0.3/s; depth 5: 4 kills in 8 s = 0.5/s -> 0.5 / 0.3
  close(escalation(tl, { 1: 10, 5: 8 }), 0.5 / 0.3);
  assert.ok(Number.isNaN(escalation(tl, { 1: 10 })), "no depth-5 time is NaN, not a pass");
});

test("novelty: first sightings and the longest gap between them inside the window", () => {
  const n = novelty(tl, 30);
  assert.deepEqual(n.sightings.map((s) => s.key), ["enemy:swarmer", "proc:blast:blast", "enemy:runner", "word:VULNERABLE:plating"]);
  close(n.longestGap, 18); // 0, 9, 10, 12, then the run ends at 30
  const short = novelty(tl, 30, 11); // window 11 s: 0, 9, 10, end 11
  assert.equal(short.count, 3);
  close(short.longestGap, 9);
});
