import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { autopilot } from "../src/harness.js";
import { recordGame, replayLog, stateHash } from "../src/runlog.js";
import { createReplayer, joinLogs, pack, unpack, watchable } from "../src/replay.js";
import { SIM_VERSION } from "../src/sim-version.js";

// Viral loop V3: a recorded run watched through the replayer, at a real frame rate, ends exactly where the run did.
function botRun(key) {
  const game = createGame(key, createStorage());
  const rec = recordGame(game, { simVersion: SIM_VERSION });
  game.dive();
  if (game.reroll()) game.reroll(); // rerolls are actions too
  game.release(game.day.draft[0]);
  let i = 0;
  while (game.state !== "result" && i < 2e5) {
    const dt = 1 / 60 + (i++ % 5) * 1e-4;
    if (game.state === "dying") game.step(dt, null);
    else if (game.state === "fight" || game.state === "endless") game.step(dt, autopilot(game.world, (p) => p.offers[0]));
    else if (game.state === "pick") game.takePick(game.world.pendingPick.offers[0] ?? null);
    else if (game.state === "reel") game.takeReel(game.reelOffers[0]);
    else if (game.state === "door") game.takeDoor(0);
    else if (game.state === "finalChoice") game.chooseEndless(false);
  }
  return { game, log: rec.log() };
}
const run = botRun("2026-11-10");

test("watching a run at 30 fps stops at each action and ends on the same result", () => {
  const r = createReplayer(run.log);
  const seen = [];
  for (let n = 0; n < 1e6 && !r.done; n++) {
    const out = r.advance(1 / 30);
    if (out?.action) { seen.push(out.action); assert.deepEqual(r.advance(1 / 30), out, "it waits on the action until act()"); r.act(); }
  }
  assert.ok(r.done);
  assert.deepEqual(seen.slice(0, 2), ["dive", "reroll"]);
  assert.ok(seen.includes("release") && seen.includes("takeReel"));
  assert.equal(stateHash(r.game.world), stateHash(run.game.world));
  assert.deepEqual(r.game.result, run.game.result);
  assert.equal(r.at, 1);
});

test("seek jumps to a time with no drawing, then plays on to the same end", () => {
  const r = createReplayer(run.log);
  r.seek(60);
  assert.ok(r.game.world.runTime >= 60 && r.game.world.runTime < 61);
  assert.equal(r.game.world.events.damage.length, 0, "events cleared while seeking");
  while (!r.done) { const out = r.advance(1); if (out?.action) r.act(); }
  assert.deepEqual(r.game.result, replayLog(run.log).result);
});

test("joinLogs joins chunks in order; pack and unpack round-trip a log", async () => {
  const e = run.log.entries, cut = 500;
  const joined = joinLogs([{ ...run.log, entries: e.slice(0, cut) }, { ...run.log, entries: e.slice(cut) }]);
  assert.deepEqual(joined, run.log);
  const b64 = await pack(run.log);
  assert.ok(b64.length < 200_000, `a whole dive packs small (${b64.length})`);
  assert.deepEqual(await unpack(b64), run.log);
});

test("watchable: today's run after your own dive; another sim never", () => {
  const meta = { day: "2026-11-15", simVersion: SIM_VERSION };
  assert.equal(watchable(meta, { today: "2026-11-15", filedToday: false }), "after-dive");
  assert.equal(watchable(meta, { today: "2026-11-15", filedToday: true }), "now");
  assert.equal(watchable({ ...meta, day: "2026-11-14" }, { today: "2026-11-15", filedToday: false }), "now");
  assert.equal(watchable({ ...meta, simVersion: "old" }, { today: "2026-11-15", filedToday: true }), "old-sim");
});

test("loadReplay joins the server's gzipped chunks; a 404 or an outage is null", async () => {
  const { loadReplay } = await import("../src/replay.js");
  const e = run.log.entries;
  const chunks = [await pack({ ...run.log, entries: e.slice(0, 300) }), await pack({ ...run.log, entries: e.slice(300) })];
  const ok = async (url) => ({ ok: true, json: async () => ({ runId: "r1", day: "2026-11-10", username: "Mat", simVersion: SIM_VERSION, chunks, url }) });
  const got = await loadReplay("https://b.test", "r1", ok);
  assert.equal(got.meta.username, "Mat");
  assert.equal(got.meta.url, "https://b.test/runs/r1/replay");
  assert.deepEqual(got.log, run.log);
  assert.equal(await loadReplay("https://b.test", "r1", async () => ({ ok: false })), null);
  assert.equal(await loadReplay("https://b.test", "r1", async () => { throw new Error("offline"); }), null);
});

test("the watch cards: each pick shows its offers with the pick lit; the end card compares and offers your turn", async () => {
  const { pickCard, endModel } = await import("../src/ui/watch.js");
  const game = createGame("2026-11-10", createStorage());
  game.dive();
  const first = pickCard("release", game.day.draft[1], game);
  assert.equal(first.title, "FIRST PICK");
  assert.deepEqual(first.offers.map((o) => o.picked), [false, true, false]);
  assert.equal(pickCard("dive", null, game), null);
  assert.equal(pickCard("chooseEndless", true, game).title, "ON INTO ENDLESS");
  const meta = { username: "Mat", day: "2026-11-10" };
  const theirs = { cleared: true, clearTime: 200, tierReached: 6 }, mine = { cleared: false, tierReached: 4 };
  assert.deepEqual(endModel(meta, theirs, null, { today: "2026-11-10" }), { name: "Mat", line: "broke it: 6/6 in 3:20", vs: null, turn: true });
  assert.deepEqual(endModel(meta, theirs, mine, { today: "2026-11-10" }), { name: "Mat", line: "broke it: 6/6 in 3:20", vs: "you 4/6 · Mat 6/6 in 3:20", turn: false });
  assert.equal(endModel(meta, theirs, null, { today: "2026-11-11" }).turn, false, "a past day's run: back to the lab");
});
