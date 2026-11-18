// The ranked-run orchestration (src/ranked.js) with a stub game and client. main.js's wiring is tested in main-board.test.js
// (a separate file: importing runlog.js here would load the real game.js before main-board's loader hooks could replace it).
import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeLog, recordGame } from "../src/runlog.js";
import { askTicket, trackRankedRun } from "../src/ranked.js";

const unchunk = (b64) => decodeLog(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

// A client that records every call; startRun answers `ticket`.
function stubClient({ account = { id: "acc", username: "diver" }, ticket = null } = {}) {
  const calls = { startRun: 0, checkpoint: [], finish: [] };
  return {
    calls,
    account: () => account,
    startRun: async () => { calls.startRun++; return ticket; },
    checkpoint: async (runId, cp, chunk) => { calls.checkpoint.push({ runId, cp, chunk }); return { ok: true }; },
    finish: async (runId, body, chunk) => { calls.finish.push({ runId, body, chunk }); return { status: "passed" }; },
  };
}

// A stub game with the run log's methods: release opens floor 1, takeReel opens the next floor, and a step runs `onStep` (a test's floor
// change or death) after advancing the clock.
function stubGame() {
  const g = { key: "2026-11-06", day: { firstMeet: false }, state: "lab", world: null, owned: null, result: null, onStep: null };
  g.dive = () => {};
  g.release = () => { g.world = { tier: 1, clearTime: null, runTime: 0 }; g.owned = new Map([["spark", 1]]); g.state = "fight"; };
  g.takeReel = () => { g.world.tier++; g.owned.set("spark", 2); g.state = "fight"; };
  g.step = (dt) => { g.world.runTime += dt; g.onStep?.(); };
  for (const m of ["takePick", "reroll", "chooseEndless", "takeReward"]) g[m] = () => {};
  return g;
}

function ranked() {
  const game = stubGame(), rec = recordGame(game, { simVersion: "test" }), client = stubClient();
  trackRankedRun({ game, rec, client, runId: "run1" });
  return { game, rec, client };
}

test("ranked run: one checkpoint per floor change, from a step or an action, each with the entries since the last", () => {
  const { game, rec, client } = ranked();
  game.release("spark");
  for (let i = 0; i < 3; i++) game.step(0.25, { mx: 0, my: 0, dash: false });
  game.state = "reel";
  game.takeReel("bolt"); // the floor changes inside an action
  game.step(0.25, { mx: 1, my: 0, dash: false });
  game.onStep = () => { if (game.world.tier === 2) game.world.tier = 3; }; // and inside a step
  game.step(0.25, { mx: 1, my: 0, dash: false });
  game.step(0.25, { mx: 1, my: 0, dash: false });
  const cps = client.calls.checkpoint;
  assert.deepEqual(cps.map((c) => [c.runId, c.cp.seq, c.cp.tier]), [["run1", 0, 1], ["run1", 1, 2], ["run1", 2, 3]]);
  assert.deepEqual(cps[1].cp, { seq: 1, tier: 2, killed: false, timeAlive: 0.75, clearTime: null, build: { spark: 2 }, score: 0, kills: 0, bestChain: 0 }, "the score, kills and best chain so far rides along (score S3; 0 for a world with no score)");
  const chunks = cps.map((c) => unchunk(c.chunk));
  assert.deepEqual(chunks.map((l) => l.entries.length), [1, 4, 2], "release | 3 steps + takeReel | 2 steps");
  assert.equal(chunks[0].key, game.key);
  assert.equal(chunks[0].simVersion, "test");
  assert.deepEqual(chunks.flatMap((l) => l.entries), rec.log().entries.slice(0, 7));
  assert.equal(client.calls.finish.length, 0);
});

test("ranked run: the finish goes once, at result, with the remaining entries, then nothing more", () => {
  const { game, client } = ranked();
  game.release("spark");
  game.step(0.25, { mx: 0, my: 0, dash: false });
  game.onStep = () => { game.state = "result"; game.result = { tierReached: 1, stats: { time: 0.5 } }; };
  game.step(0.25, null);
  game.step(0.25, null);
  game.takeReel("x");
  assert.equal(client.calls.checkpoint.length, 1);
  assert.equal(client.calls.finish.length, 1);
  const f = client.calls.finish[0];
  assert.equal(f.runId, "run1");
  assert.deepEqual(f.body, { seq: 1, result: game.result });
  assert.equal(unchunk(f.chunk).entries.length, 2, "the two steps since floor 1's checkpoint");
});

test("askTicket gives up after the wait and resolves null", async () => {
  const client = { startRun: () => new Promise(() => {}) };
  assert.equal(await askTicket(client, { wait: 5 }), null);
  assert.deepEqual(await askTicket({ startRun: async () => ({ runId: "r", day: "d" }) }), { runId: "r", day: "d" });
});


test("reloadOnce: true the first time per mark, false after, and false when session storage throws", async () => {
  const { reloadOnce } = await import("../src/ranked.js");
  const m = new Map();
  const store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.equal(reloadOnce(store, "a|d1"), true);
  assert.equal(reloadOnce(store, "a|d1"), false);
  assert.equal(reloadOnce(store, "a|d2"), true);
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  assert.equal(reloadOnce(blocked, "a|d1"), false);
  assert.equal(reloadOnce(undefined, "a|d1"), false);
});

test("ranked run: a checkpoint the first time clearTime is set (the boss kill), once", () => {
  const { game, client } = ranked();
  game.release("spark");
  game.world.tier = 6;
  game.step(1, null); // tier 6 seen: checkpoint 1
  game.onStep = () => { game.world.clearTime ??= game.world.runTime; };
  game.step(1, null); // the kill
  game.step(1, null);
  const cps = client.calls.checkpoint.map((c) => c.cp);
  assert.deepEqual(cps.map((c) => [c.seq, c.tier, c.killed, c.clearTime]), [[0, 1, false, null], [1, 6, false, null], [2, 6, true, 2]]);
});

test("ranked run: a checkpoint every 30 s of world time on a long floor, each with only its own entries", () => {
  const { game, client } = ranked();
  game.release("spark");
  for (let i = 0; i < 70; i++) game.step(1, null);
  const cps = client.calls.checkpoint;
  assert.deepEqual(cps.map((c) => [c.cp.seq, c.cp.tier, c.cp.timeAlive]), [[0, 1, 0], [1, 1, 30], [2, 1, 60]]);
  assert.deepEqual(cps.map((c) => unchunk(c.chunk).entries.length), [1, 30, 30]);
  game.takeReel("bolt"); // a new floor resets the 30 s count
  for (let i = 0; i < 29; i++) game.step(1, null);
  assert.equal(client.calls.checkpoint.length, 4);
  game.step(1, null);
  assert.deepEqual(client.calls.checkpoint.slice(3).map((c) => [c.cp.seq, c.cp.tier, c.cp.timeAlive]), [[3, 2, 70], [4, 2, 100]]);
});

test("askTicket passes the day, and hands an answer that comes after the wait to onLate", async () => {
  let day, answer;
  const late = [];
  const client = { startRun: (d) => { day = d; return new Promise((r) => { answer = r; }); } };
  assert.equal(await askTicket(client, { day: "2026-11-06", wait: 5, onLate: (t) => late.push(t) }), null);
  assert.equal(day, "2026-11-06");
  answer({ runId: "r", day: "2026-11-06" });
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(late, [{ runId: "r", day: "2026-11-06" }]);
  const quick = [];
  assert.deepEqual(await askTicket({ startRun: async () => ({ runId: "q" }) }, { onLate: (t) => quick.push(t) }), { runId: "q" });
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(quick, [], "an answer in time is not late");
});
