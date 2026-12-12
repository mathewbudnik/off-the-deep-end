// The run file (src/ui/runfile.js, score S4): a board row opens another diver's run, read by replaying its log.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { autopilot } from "../src/harness.js";
import { recordGame } from "../src/runlog.js";
import { readRunFile, runFileModel } from "../src/ui/runfile.js";

// A first-offer bot run recorded as the board would hold it; stopAt cuts it off on entering that tier (an abandoned run).
function botLog(key, { stopAt = null } = {}) {
  const game = createGame(key, createStorage());
  const rec = recordGame(game, { simVersion: "test" });
  game.dive(); game.release(game.day.draft[0]);
  for (let i = 0; game.state !== "result" && i < 1e6; i++) {
    const w = game.world;
    if (stopAt && w.tier === stopAt) break;
    if (game.state === "dying") game.step(1 / 20, null);
    else if (game.state === "fight" || game.state === "endless") game.step(1 / 20, autopilot(w));
    else if (game.state === "pick") game.takePick(w.pendingPick.offers[0] ?? null);
    else if (game.state === "reel") game.takeReel(game.reelOffers[0] ?? null);
    else if (game.state === "door") game.takeDoor(0);
    else if (game.state === "finalChoice") game.chooseEndless(true);
    else if (game.state === "reward") game.takeReward(game.rewardOffers[0] ?? null);
  }
  return { log: rec.log(), game };
}

test("readRunFile replays a finished run to the same result, with its doors, doses and killer", () => {
  const { log, game } = botLog("2026-11-05");
  const f = readRunFile(log);
  assert.equal(f.finished, true);
  assert.equal(f.result.score.total, game.result.score.total);
  assert.equal(f.result.stats.kills, game.result.stats.kills);
  assert.deepEqual(f.doors, game.result.doors);
  assert.deepEqual(f.doses, game.result.doses ?? []);
  if (!game.result.cleared) assert.match(f.killer, /· depth \d/, "a death names what killed the diver");
});

test("an abandoned run reads its score and kills from the world where it stopped", () => {
  const { log, game } = botLog("2026-11-07", { stopAt: 3 }); // 2026-11-05 until fight plan stage 1 (2026-12-03): its bot now dies before floor 3
  const f = readRunFile(log);
  assert.equal(f.finished, false);
  assert.equal(f.result.stats.kills, game.world.kills);
  assert.ok(f.result.score.total > 0);
});

test("runFileModel: the row's numbers alone, then the file's route, ledger and end", () => {
  const row = { position: 3, runId: "r1", username: "Deepwell", title: "SENIOR DIVER", suit: "mint", score: 48115, kills: 214, bestChain: 133, tier: 6, killed: true, timeAlive: 204, clearTime: 204, build: { "rage-juice": 3, "daisy-zapper": 1, nope: 2 } };
  const bare = runFileModel(row);
  assert.deepEqual(bare.head, { place: 3, name: "Deepwell", title: "SENIOR DIVER", suit: "mint", depth: "6/6", time: "3:24" });
  assert.deepEqual(bare.build.map((b) => [b.id, b.level]), [["rage-juice", 3], ["daisy-zapper", 1]], "highest level first; unknown ids dropped");
  assert.equal(bare.route, null);
  assert.equal(bare.ledger, null);
  assert.equal(bare.total, 48115);
  assert.deepEqual(bare.facts, { chain: 133, kills: 214, end: null });
  const score = { total: 48115, depths: 6, layers: 3, cleared: true, dive: 30000, endless: 0, combat: 16315, cleanFloors: 1, events: 1, bossSpeed: 0, bestMultiplier: 3, bestChain: 133 };
  const file = { finished: true, killer: null, doors: ["flooded", "vents"], doses: [{ id: "rage-juice", cost: "heart", reel: 2 }], result: { key: "2026-11-04", cleared: true, score, stats: { kills: 214 } } };
  const m = runFileModel(row, file);
  assert.deepEqual(m.route, [{ dose: false, text: "2 FLOODED" }, { dose: true, text: "DOSE Rage Juice · a heart" }, { dose: false, text: "3 VENTS" }]);
  assert.equal(m.ledger.reduce((a, r) => a + r.points, 0), 48115);
  assert.equal(m.facts.end, "Contained");
  assert.equal(runFileModel(row, { ...file, killer: "SWARMER · depth 4" }).facts.end, "Terminated by SWARMER · depth 4");
  assert.equal(runFileModel(row, { ...file, finished: false }).facts.end, "Abandoned at depth 6/6");
});
