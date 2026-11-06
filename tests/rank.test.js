import { test } from "node:test";
import assert from "node:assert/strict";
import { rankOf, compareRank, rankOfResult } from "../src/rank.js";

const better = (a, b) => compareRank(a, b) < 0;

test("a 6/6 kill at 200 s beats a 6/6 death at 400 s", () => {
  const kill = rankOf({ tier: 6, killed: true, timeAlive: 200, clearTime: 200 });
  const death = rankOf({ tier: 6, killed: false, timeAlive: 400 });
  assert.ok(better(kill, death));
});

test("a 6/6 kill at 180 s beats a 6/6 kill at 200 s", () => {
  const fast = rankOf({ tier: 6, killed: true, timeAlive: 180, clearTime: 180 });
  const slow = rankOf({ tier: 6, killed: true, timeAlive: 200, clearTime: 200 });
  assert.ok(better(fast, slow));
});

test("+1 at 210 s beats a 6/6 kill at 150 s", () => {
  const endless = rankOf({ tier: 7, killed: true, timeAlive: 210, clearTime: 150 });
  const kill = rankOf({ tier: 6, killed: true, timeAlive: 150, clearTime: 150 });
  assert.ok(better(endless, kill));
});

test("4/6 at 90 s beats 4/6 at 80 s", () => {
  const longer = rankOf({ tier: 4, killed: false, timeAlive: 90 });
  const shorter = rankOf({ tier: 4, killed: false, timeAlive: 80 });
  assert.ok(better(longer, shorter));
});

test("+18 at 500 s loses to +20 at 450 s", () => {
  const plus18 = rankOf({ tier: 24, killed: true, timeAlive: 500, clearTime: 150 });
  const plus20 = rankOf({ tier: 26, killed: true, timeAlive: 450, clearTime: 150 });
  assert.ok(better(plus20, plus18));
  assert.ok(!better(plus18, plus20));
});

test("rankOfResult ranks a death on floor 4, a 6/6 report filed, and a death in endless", () => {
  const diedFloor4 = { tierReached: 4, cleared: false, stats: { time: 90 } };
  const filedReport = { tierReached: 6, cleared: true, clearTime: 200, stats: { time: 200 } };
  const diedEndless = { tierReached: 6, cleared: true, clearTime: 200, endless: { tier: 8, bosses: 1 }, stats: { time: 400, endlessTime: 120 } };
  assert.deepEqual(rankOfResult(diedFloor4), [4, 0, 90]);
  assert.deepEqual(rankOfResult(filedReport), [6, 1, -200]);
  assert.deepEqual(rankOfResult(diedEndless), [8, 1, 400]);
});
