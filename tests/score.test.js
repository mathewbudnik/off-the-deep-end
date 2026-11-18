// The run's score (src/score.js, docs/2026-11-16-score-and-board-design.md): the chain, the stall clock, the breakdown, and balance gates
// that keep it fair (tools/score_report.mjs prints the full picture).
import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAIN, KILL_POINTS, RUNG, FLOOR_QUOTA, MASTERY, STALL, createScore, scoreKill, scoreHurt, tickChain, stallFactor, breakdown, scoreFloorStart, scoreFloorEnd } from "../src/score.js";
import { FINAL_TIER, TIER_SECONDS, FINAL_GRACE_SECONDS } from "../src/waves.js";
import { simulateRun, SKILL } from "../src/harness.js";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { recordGame, replayLog } from "../src/runlog.js";
import { autopilot } from "../src/harness.js";

const world = (over = {}) => ({ t: 0, tier: 1, tierT: 0, endless: false, heartsLost: 0, tiersSurvived: 0, layersBroken: 0, eventsWon: 0, clearTime: null, bossesBeaten: 0, score: createScore(), ...over });
const kill = (w, type = "swarmer") => scoreKill(w, { type });

test("the chain climbs a stage every CHAIN.per kills, capped at the top stage", () => {
  assert.deepEqual(CHAIN.stages, [1, 1.5, 2, 2.5, 3, 4]);
  const w = world();
  for (let i = 0; i < CHAIN.per - 1; i++) kill(w);
  assert.equal(w.score.stage, 0);
  kill(w);
  assert.equal(w.score.stage, 1);
  for (let i = 0; i < CHAIN.per * 20; i++) kill(w);
  assert.equal(w.score.stage, CHAIN.stages.length - 1);
  assert.equal(w.score.bestChain, CHAIN.per * 21);
});

test("a kill scores its foe's points times the multiplier", () => {
  const w = world();
  kill(w, "puffer");
  assert.equal(w.score.combat, KILL_POINTS.puffer);
  w.score.stage = 3;
  kill(w, "swarmer");
  assert.equal(w.score.combat, KILL_POINTS.puffer + KILL_POINTS.swarmer * CHAIN.stages[3]);
  kill(w, "boss");
  assert.equal(w.score.combat, KILL_POINTS.puffer + KILL_POINTS.swarmer * CHAIN.stages[3], "the boss scores through layers and the clear");
});

test("a hit keeps half the stages, rounded down; the timer drops a stage at a time", () => {
  const w = world();
  w.score.stage = 5; w.score.chain = 5 * CHAIN.per;
  scoreHurt(w);
  assert.equal(w.score.stage, 2);
  assert.equal(w.score.chain, 2 * CHAIN.per);
  w.score.lastKillT = 0; w.t = CHAIN.timer - 0.01;
  tickChain(w);
  assert.equal(w.score.stage, 2, "inside the timer nothing drops");
  w.t = CHAIN.timer;
  tickChain(w);
  assert.equal(w.score.stage, 1);
  w.t += CHAIN.timer; tickChain(w);
  assert.equal(w.score.stage, 0);
  w.t += CHAIN.timer; tickChain(w);
  assert.equal(w.score.chain, 0);
  assert.equal(w.score.lastKillT, null, "an empty chain stops ticking");
});

test("the stall clock: a boss floor's kills halve every STALL.halfLife seconds past it; regular floors never decay", () => {
  const par = TIER_SECONDS + FINAL_GRACE_SECONDS;
  assert.equal(stallFactor(world({ tier: 3, tierT: 999 })), 1);
  assert.equal(stallFactor(world({ tier: FINAL_TIER, tierT: par })), 1);
  assert.equal(stallFactor(world({ tier: FINAL_TIER, tierT: par + STALL.halfLife })), 0.5);
  assert.equal(stallFactor(world({ tier: FINAL_TIER, tierT: par + 4 * STALL.halfLife })), 1 / 16);
  const late = world({ tier: FINAL_TIER, tierT: par + 2 * STALL.halfLife });
  kill(late, "puffer");
  assert.equal(late.score.combat, Math.round(KILL_POINTS.puffer / 4));
});

const ladder = (n) => RUNG * n * (n + 1) / 2;
test("the breakdown: depths survived, layers, the clear, clean floors, events and boss speed", () => {
  const w = world({ tier: FINAL_TIER, tiersSurvived: 5, layersBroken: 3, clearTime: 200, bossesBeaten: 1, eventsWon: 2 });
  w.score.cleanFloors = 3; w.score.bossTime = MASTERY.bossPar - 10; w.score.combat = 1234;
  const b = breakdown(w);
  assert.equal(b.depths, 6);
  assert.equal(b.rungs, 9, "six depths and three layers");
  assert.equal(b.progress, ladder(9));
  assert.equal(b.bossSpeed, 10 * MASTERY.bossPerSecond);
  assert.equal(b.mastery, 3 * MASTERY.cleanFloor + 2 * MASTERY.event + 10 * MASTERY.bossPerSecond);
  assert.equal(b.total, b.progress + b.combat + b.mastery);
  const dead = breakdown(world({ tier: 3, tiersSurvived: 2 }));
  assert.equal(dead.progress, ladder(2), "reaching depth 3 is not surviving it");
  assert.equal(breakdown(world({ tier: 9, tiersSurvived: 5, layersBroken: 3, clearTime: 1, bossesBeaten: 2, score: { ...createScore(), endlessFloors: 2 } })).progress, ladder(12));
});

test("one rung further always outscores any kills and mastery on the rung below", () => {
  for (let rungs = 0; rungs < 40; rungs++) {
    const at = (n, combat, eventsWon) => breakdown(world({ tiersSurvived: Math.min(5, n), layersBroken: 0, eventsWon, score: { ...createScore(), combat, endlessFloors: Math.max(0, n - 5) } }));
    const best = at(rungs, 1e9, 500), worst = at(rungs + 1, 0, 0);
    assert.ok(worst.total > best.total, `rung ${rungs + 1} with nothing beats rung ${rungs} with everything`);
    assert.equal(best.total, best.progress + best.combat + best.mastery, "the ledger still adds up under the cap");
  }
  const low = breakdown(world({ tiersSurvived: 3, score: { ...createScore(), combat: 900 } })), high = breakdown(world({ tiersSurvived: 3, score: { ...createScore(), combat: 2500 } }));
  assert.ok(high.total > low.total, "on the same rung, more kills still win");
});

test("a floor survived under its kill quota climbs no rung and is not a clean floor", () => {
  const floor = (w, kills) => { scoreFloorStart(w); for (let i = 0; i < kills; i++) kill(w); scoreFloorEnd(w); };
  const fought = world({ tiersSurvived: 1 }), stalled = world({ tiersSurvived: 1 });
  floor(fought, FLOOR_QUOTA.dive); floor(stalled, FLOOR_QUOTA.dive - 1);
  assert.deepEqual([breakdown(fought).rungs, breakdown(fought).cleanFloors, breakdown(fought).stalledFloors], [1, 1, 0]);
  assert.deepEqual([breakdown(stalled).rungs, breakdown(stalled).cleanFloors, breakdown(stalled).stalledFloors], [0, 0, 1]);
  const deep = world({ endless: true, tiersSurvived: 5, layersBroken: 3, clearTime: 1, bossesBeaten: 1 });
  floor(deep, FLOOR_QUOTA.endless - 1);
  assert.equal(breakdown(deep).endlessFloors, 0, "an endless floor under quota does not count");
  assert.equal(breakdown(deep).rungs, 9, "and costs none of the dive's rungs");
  floor(deep, FLOOR_QUOTA.endless);
  assert.equal(breakdown(deep).endlessFloors, 1);
});

test("the result carries the score, and a replay recomputes the same one", () => {
  const game = createGame("2026-10-24", createStorage(), { rngSeed: 3 });
  const rec = recordGame(game, { simVersion: "test", rngSeed: 3 });
  game.dive(); game.release(game.day.draft[0]);
  for (let i = 0; i < 2e5 && game.state !== "result"; i++) {
    if (game.state === "dying") game.step(1 / 20, null);
    else if (game.state === "fight" || game.state === "endless") game.step(1 / 20, autopilot(game.world, (p) => p.offers[0]));
    else if (game.state === "pick") game.takePick(game.world.pendingPick.offers[0] ?? null);
    else if (game.state === "reel") game.takeReel(game.reelOffers[0]);
    else if (game.state === "door") game.takeDoor(0);
    else if (game.state === "finalChoice") game.chooseEndless(false);
  }
  const s = game.result.score;
  assert.ok(s.total > 0 && s.combat > 0 && s.progress > 0);
  assert.equal(s.total, s.progress + s.combat + s.mastery);
  assert.deepEqual(replayLog(rec.log()).result.score, s);
});

// Balance gates. A turtle only ever takes defence and mobility cards (base gun damage, few kills, kites the boss): at the same depth it
// must score below a fair run. Further always outranks more kills (Mathew 2026-11-18), which replaced the old bound on combat's share of the total.
const turtle = (wants) => { const take = (o, owned) => wants.find((id) => o.includes(id) && (owned.get(id) || 0) < 3) ?? null; return { draft: (d) => take(d.draft, new Map()) ?? d.draft[2], reel: take, pod: take }; };
const days = Array.from({ length: 8 }, (_, i) => new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10));
const runOf = (key, strategy, opts) => { let g; simulateRun(key, strategy, 1, { tells: true, react: SKILL.gamer, ...opts, onGame: (x) => { g = x; } }); return g.result; };
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

test("balance: on real runs further always scores more, and a turtle never outscores a fair run at the same depth", () => {
  const fair = days.map((k) => runOf(k, "synergy")), turt = days.map((k) => runOf(k, "turtle", { strategy: turtle(["beefcake-gland", "healer-drone", "immortal-meat-pact", "fizzy-legs"]) }));
  const runs = [...fair, ...turt];
  for (const a of runs) for (const b of runs) if (a.score.rungs > b.score.rungs) assert.ok(a.score.total > b.score.total, `rung ${a.score.rungs} scored ${a.score.total}, rung ${b.score.rungs} scored ${b.score.total}`);
  const boss = (rs) => rs.filter((r) => r.tierReached >= FINAL_TIER && !r.cleared).map((r) => r.score.total);
  if (boss(fair).length && boss(turt).length) assert.ok(median(boss(turt)) < median(boss(fair)), "the turtle at the boss scores below a fair run there");
  assert.ok(median(turt.map((r) => r.score.total)) < median(fair.map((r) => r.score.total)));
  const cleared = fair.filter((r) => r.cleared).map((r) => r.score.total), died = fair.filter((r) => !r.cleared).map((r) => r.score.total);
  if (cleared.length && died.length) assert.ok(median(cleared) > median(died));
});
