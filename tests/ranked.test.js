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
  assert.deepEqual(cps[1].cp, { seq: 1, tier: 2, killed: false, timeAlive: 0.75, clearTime: null, build: { spark: 2 } });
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
